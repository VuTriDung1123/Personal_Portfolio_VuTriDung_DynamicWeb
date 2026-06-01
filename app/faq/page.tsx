"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import ReCAPTCHA from "react-google-recaptcha";
import MatrixRain from "@/components/MatrixRain";
import { getSectionContent } from "@/lib/actions";
import { Lang } from "@/lib/data";

type FaqItem = { q: string; a: string; };
type SectionData = { contentEn: string; contentVi: string; contentJp: string; };

export default function HackerFaqPage() {
    const [viewLang, setViewLang] = useState<Lang>("en");
    const [allFaq, setAllFaq] = useState<{ en: FaqItem[], vi: FaqItem[], jp: FaqItem[] }>({ en: [], vi: [], jp: [] });
    const [isLoading, setIsLoading] = useState(true);
    const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

    const [isSending, setIsSending] = useState(false);
    const [sendMsg, setSendMsg] = useState<{ text: string, type: 'success' | 'error' | '' }>({ text: '', type: '' });
    const recaptchaRef = useRef<ReCAPTCHA>(null);

    useEffect(() => {
        const savedLang = localStorage.getItem("sakura_lang") as Lang;
        if (savedLang && ['en', 'vi', 'jp'].includes(savedLang) && savedLang !== viewLang) {
            setViewLang(savedLang);
        }

        getSectionContent("faq_data").then((data) => {
            if (data) {
                const sec = data as unknown as SectionData;
                try {
                    setAllFaq({
                        en: JSON.parse(sec.contentEn || "[]"),
                        vi: JSON.parse(sec.contentVi || "[]"),
                        jp: JSON.parse(sec.contentJp || "[]")
                    });
                } catch (e) { console.error("JSON Error:", e); }
            }
            setTimeout(() => setIsLoading(false), 800);
        });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const toggleFaq = (index: number) => setExpandedIndex(expandedIndex === index ? null : index);
    const currentList = allFaq[viewLang];

    const handleSendMail = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        const token = recaptchaRef.current?.getValue();
        if (!token) {
            setSendMsg({ text: '[ERROR]: MISSING_HUMAN_VERIFICATION', type: 'error' });
            return;
        }

        setIsSending(true);
        setSendMsg({ text: '> UPLOADING_PAYLOAD...', type: '' });

        const formData = new FormData(e.currentTarget);
        formData.append('recaptchaToken', token); 
        
        const file = formData.get('file') as File;
        if (file && file.size > 4 * 1024 * 1024) {
            setSendMsg({ text: '[ERROR]: FILE_TOO_LARGE (Max 4MB)', type: 'error' });
            setIsSending(false);
            return;
        }

        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                body: formData,
            });

            if (res.ok) {
                setSendMsg({ text: '[SUCCESS]: MESSAGE_TRANSMITTED_TO_OWNER', type: 'success' });
                (e.target as HTMLFormElement).reset(); 
                recaptchaRef.current?.reset();
            } else {
                const errorData = await res.json();
                setSendMsg({ text: errorData.error || '[ERROR]: TRANSMISSION_FAILED', type: 'error' });
                recaptchaRef.current?.reset();
            }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            setSendMsg({ text: '[ERROR]: NETWORK_INTERFERENCE', type: 'error' });
        } finally {
            setIsSending(false);
            setTimeout(() => setSendMsg({ text: '', type: '' }), 5000); 
        }
    };

    return (
        <main className="min-h-screen font-mono text-[#00ff41] relative bg-black text-lg">
            <div className="fixed inset-0 z-0 opacity-40"><MatrixRain /></div>

            <div className="fixed top-5 left-5 z-50">
                <Link href="/" className="bg-black/80 border border-[#00ff41] text-[#00ff41] px-4 py-2 font-bold text-sm shadow-[0_0_10px_rgba(0,255,65,0.3)] hover:bg-[#00ff41] hover:text-black transition">
                    &lt;&lt; BACK_TO_ROOT
                </Link>
            </div>

            <div className="max-w-[900px] mx-auto pt-32 pb-20 px-5 relative z-10">
                <div className="border-b-2 border-dashed border-[#00ff41] pb-5 mb-10">
                    <h1 className="text-4xl md:text-5xl m-0 leading-none shadow-[#00ff41]">SYSTEM_HELP // KNOWLEDGE_BASE</h1>
                    <p className="text-sm text-[#008f11] mt-3">&gt; Accessing frequently asked queries protocol...</p>
                </div>

                <div className="flex gap-4 mb-10 items-center overflow-x-auto pb-2">
                    <span className="text-[#008f11] font-bold text-sm whitespace-nowrap">&gt; SELECT_MODULE:</span>
                    {[{ code: 'vi', label: 'VI_VN' }, { code: 'en', label: 'EN_US' }, { code: 'jp', label: 'JA_JP' }].map((lang) => (
                        <button
                            key={lang.code}
                            onClick={() => { setViewLang(lang.code as Lang); setExpandedIndex(null); }}
                            className={`px-4 py-1 border text-sm font-bold transition-all whitespace-nowrap ${viewLang === lang.code ? 'bg-[#00ff41] text-black border-[#00ff41] shadow-[0_0_10px_#00ff41]' : 'bg-black text-[#00ff41] border-[#333] hover:border-[#00ff41]'}`}
                        >
                            [ {lang.label} ]
                        </button>
                    ))}
                </div>

                {isLoading ? (
                    <div className="text-center text-2xl mt-20">DECRYPTING_DATA... <span className="animate-ping">_</span></div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {currentList && currentList.length > 0 ? (
                            currentList.map((item, index) => (
                                <div key={index} className="bg-[#050505] border border-[#008f11] transition-all hover:border-[#00ff41]">
                                    <button onClick={() => toggleFaq(index)} className={`w-full text-left p-5 border-none text-[#00ff41] text-xl font-bold cursor-pointer flex items-center justify-between ${expandedIndex === index ? 'bg-[#00ff41]/10' : 'bg-transparent'}`}>
                                        <span className="flex gap-3 items-center"><span className="text-[#008f11]">&gt;</span> ./run_query --q="{item.q}"</span>
                                        <span className="text-lg">{expandedIndex === index ? '[-]' : '[+]'}</span>
                                    </button>
                                    {expandedIndex === index && (
                                        <div className="p-6 border-t border-dashed border-[#008f11] text-gray-300 leading-relaxed text-base bg-black/50">
                                            <div className="mb-3 text-[#008f11] text-sm">[SYSTEM_OUTPUT]: Processing... Done.</div>
                                            <div className="animate-in fade-in slide-in-from-top-2">&gt;&gt; {item.a}</div>
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="text-center p-10 border border-dashed border-[#333] text-red-500">[ERROR]: NO_DATA_FOUND_FOR_THIS_LANGUAGE</div>
                        )}
                    </div>
                )}

                <div className="mt-20 border border-[#00ff41] bg-[#050505] p-8 shadow-[0_0_20px_rgba(0,255,65,0.1)] relative">
                    <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#00ff41]"></div>
                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#00ff41]"></div>
                    
                    <h2 className="text-2xl font-bold mb-2 border-b border-[#008f11] pb-2 inline-block">DIRECT_COMMUNICATION_PROTOCOL</h2>
                    <p className="text-sm text-[#008f11] mb-6">&gt; Secure channel to the Admin. Attachments max 4MB.</p>

                    <form onSubmit={handleSendMail} className="flex flex-col gap-5 text-sm">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-[#008f11] mb-1 font-bold">&gt; TARGET_EMAIL:</label>
                                <input type="email" name="email" required placeholder="your.email@domain.com" className="w-full bg-black border border-[#333] p-3 text-[#00ff41] focus:border-[#00ff41] outline-none transition" />
                            </div>
                            <div>
                                <label className="block text-[#008f11] mb-1 font-bold">&gt; SUBJECT:</label>
                                <input type="text" name="subject" required placeholder="Reason for contact" className="w-full bg-black border border-[#333] p-3 text-[#00ff41] focus:border-[#00ff41] outline-none transition" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[#008f11] mb-1 font-bold">&gt; PAYLOAD (Message):</label>
                            <textarea name="message" required rows={5} placeholder="Enter your message here..." className="w-full bg-black border border-[#333] p-3 text-[#00ff41] focus:border-[#00ff41] outline-none transition resize-y"></textarea>
                        </div>

                        <div>
                            <label className="block text-[#008f11] mb-1 font-bold">&gt; ATTACH_FILE (Optional):</label>
                            <input type="file" name="file" className="w-full text-gray-500 file:mr-4 file:py-2 file:px-4 file:border file:border-[#00ff41] file:bg-black file:text-[#00ff41] hover:file:bg-[#00ff41] hover:file:text-black cursor-pointer" />
                        </div>

                        <div className="flex justify-center my-2">
                            <ReCAPTCHA
                                ref={recaptchaRef}
                                sitekey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || ""}
                                theme="dark"
                            />
                        </div>

                        {sendMsg.text && (
                            <div className={`p-3 font-bold border-l-4 ${sendMsg.type === 'error' ? 'text-red-500 border-red-500 bg-red-900/20' : 'text-[#00ff41] border-[#00ff41] bg-[#00ff41]/10'}`}>
                                {sendMsg.text}
                            </div>
                        )}

                        <button type="submit" disabled={isSending} className={`mt-2 py-3 font-bold text-lg border transition-all ${isSending ? 'bg-[#333] text-gray-500 border-[#333]' : 'bg-black text-[#00ff41] border-[#00ff41] hover:bg-[#00ff41] hover:text-black shadow-[0_0_15px_rgba(0,255,65,0.2)]'}`}>
                            {isSending ? '[ TRANSMITTING... ]' : '[ EXECUTE_SEND ]'}
                        </button>
                    </form>
                </div>

                <div className="mt-10 pt-5 text-center text-[#008f11] text-sm">
                    root@system:~# exit_
                </div>
            </div>
        </main>
    );
}