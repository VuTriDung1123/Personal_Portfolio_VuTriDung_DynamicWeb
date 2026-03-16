"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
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
                                        <span className="flex gap-3 items-center"><span className="text-[#008f11]">&gt;</span> ./run_query --q=&quot;{item.q}&quot;</span>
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

                <div className="mt-20 border-t border-[#008f11] pt-5 text-center text-[#008f11] text-sm">
                    root@system:~# exit_
                </div>
            </div>
        </main>
    );
}