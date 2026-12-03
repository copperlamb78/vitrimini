import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { LEGAL_DOCS } from '../data/legalDocs';
import { applyPageSeo } from '../utils/seo';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';

interface LegalDocPageProps {
  type: 'terms' | 'privacy';
}

export function LegalDocPage({ type }: LegalDocPageProps) {
  const doc = LEGAL_DOCS[type];

  useEffect(() => {
    applyPageSeo({
      title: `${doc.title}`,
      description: doc.subtitle,
      canonicalPath: type === 'terms' ? '/termos' : '/privacidade',
    });
  }, [doc.title, doc.subtitle, type]);

  return (
    <div className="min-h-screen bg-zinc-50 pb-16 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo
              alt="Logo da VitriMini"
              className="h-8 w-auto object-contain sm:h-9"
            />
          </Link>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <ThemeToggle compact />
            <Link
              to={type === 'terms' ? '/privacidade' : '/termos'}
              className="cursor-pointer text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50"
            >
              {type === 'terms' ? 'Política de Privacidade' : 'Termos de Uso'}
            </Link>
            <Link
              to="/"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Início
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-8 max-w-3xl px-4">
        <article className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-100 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Atualizado em {doc.updatedAt}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
            {doc.title}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{doc.subtitle}</p>

          <div className="mt-8 space-y-6 border-t border-zinc-100 pt-6 dark:border-zinc-800">
            {doc.sections.map((section) => (
              <section key={section.number} className="space-y-2.5">
                <h2 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                  {section.number}. {section.title}
                </h2>
                {section.paragraphs?.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300"
                  >
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>
                        {b.boldPrefix && (
                          <strong className="font-bold text-zinc-800 dark:text-zinc-100">
                            {b.boldPrefix}{' '}
                          </strong>
                        )}
                        {b.text}
                      </li>
                    ))}
                  </ul>
                )}
                {section.table && (
                  <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                    <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
                      <thead className="bg-zinc-50 dark:bg-zinc-800/70">
                        <tr>
                          {section.table.headers.map((header, idx) => (
                            <th
                              key={idx}
                              scope="col"
                              className="border-b border-zinc-200 px-4 py-2.5 font-bold text-zinc-800 dark:border-zinc-800 dark:text-zinc-100"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 bg-white dark:divide-zinc-800 dark:bg-zinc-900">
                        {section.table.rows.map((row, rowIdx) => (
                          <tr key={rowIdx}>
                            {row.map((cell, cellIdx) => (
                              <td
                                key={cellIdx}
                                className={`px-4 py-3 align-top leading-relaxed ${
                                  cellIdx === 0
                                    ? 'font-semibold text-zinc-800 dark:text-zinc-100'
                                    : 'text-zinc-600 dark:text-zinc-300'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
}
