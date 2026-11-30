import Link from 'next/link';
import QRCode from 'qrcode';
import { ButtonLink, Logo, Meter } from '@/components/ui';

const REPO = 'https://github.com/adityapolaimusic/attendsure';

export default async function Home() {
  const qr = await QRCode.toString('https://upasthiti.example/c/k7m2q9xa4b?s=178132904&t=Hq3vZ0b9xYw', {
    type: 'svg',
    margin: 0,
    errorCorrectionLevel: 'M',
    color: { dark: '#18181b', light: '#ffffff' },
  });

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-1 text-sm">
          <a href="#how" className="hidden rounded-md px-3 py-2 text-muted hover:text-fg sm:block">
            How it works
          </a>
          <Link href="/verify" className="hidden rounded-md px-3 py-2 text-muted hover:text-fg sm:block">
            Verify a log
          </Link>
          <ButtonLink href="/signin" variant="secondary" size="sm" className="ml-2">
            Sign in
          </ButtonLink>
        </nav>
      </header>

      <main id="main" className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 md:grid-cols-[1.1fr_1fr] md:pt-16">
          <div>
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.1] sm:text-5xl">
              Attendance that can&apos;t be proxied or quietly edited.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
              Students check in by scanning a code that changes every ten seconds. Each check-in is signed by the
              student&apos;s own phone, and the register is sealed when class ends. It works without internet.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/signin" size="lg">
                Try the demo
              </ButtonLink>
              <ButtonLink href="#how" variant="secondary" size="lg">
                How it works
              </ButtonLink>
            </div>
            <p className="mt-5 text-sm text-faint">No app to install · Any phone with a camera · Open source</p>
          </div>

          <figure aria-label="Preview of the teacher's screen during check-in" className="mx-auto w-full max-w-md">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-pop" aria-hidden="true">
              <div className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold">CSE-401 · Distributed Systems</p>
                  <p className="text-muted">Dr. Debabrata Jena</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-ok-soft px-2 py-1 text-xs font-medium text-ok">
                  <span className="size-1.5 rounded-full bg-ok" /> Checking in
                </span>
              </div>
              <div className="mt-5 grid grid-cols-[auto_1fr] items-center gap-5">
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-line">
                  <div className="size-32 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
                </div>
                <div>
                  <p className="tabular text-3xl font-semibold">38</p>
                  <p className="text-sm text-muted">of 48 checked in</p>
                  <Meter value={38 / 48} label="Checked in" className="mt-3" tone="ok" />
                  <p className="mt-3 text-xs text-faint">Code changes in 7 s</p>
                </div>
              </div>
              <ul className="mt-5 divide-y divide-line border-t border-line text-sm">
                {[
                  ['Ananya Mohapatra', '9:34'],
                  ['Mohammed Rizwan', '9:34'],
                  ['Tanmayee Das', '9:33'],
                ].map(([n, t]) => (
                  <li key={n} className="flex justify-between py-2">
                    <span>{n}</span>
                    <span className="tabular text-faint">{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </figure>
        </section>

        <section id="how" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="text-2xl font-semibold">How a class works</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {[
                [
                  'The teacher starts class',
                  'A code appears on the projector and changes every ten seconds. A photo forwarded to a friend at home has expired by the time they open it.',
                ],
                [
                  'Students scan with their own phone',
                  "The phone signs the check-in with a key that can't be copied off it. One phone per student, so a friend can't check you in from theirs.",
                ],
                [
                  'The register is sealed',
                  'When check-in closes, the record is sealed and about one name in ten is drawn for a quick roll call. Nobody, including the teacher, can choose who.',
                ],
              ].map(([title, body], i) => (
                <li key={title}>
                  <span className="tabular flex size-7 items-center justify-center rounded-full bg-subtle text-sm font-semibold text-muted">
                    {i + 1}
                  </span>
                  <h3 className="mt-3 font-semibold">{title}</h3>
                  <p className="mt-1.5 leading-relaxed text-muted">{body}</p>
                </li>
              ))}
            </ol>

            <div className="mt-14 grid gap-8 border-t border-line pt-10 md:grid-cols-2">
              <div>
                <h3 className="font-semibold">Primary schools, where children have no phones</h3>
                <p className="mt-1.5 leading-relaxed text-muted">
                  The teacher counts heads and taps the few children who are absent. The register is checked against the
                  headcount and sealed, and the mid-day meal count comes from the same record. Children are counted, never
                  identified.
                </p>
              </div>
              <div>
                <h3 className="font-semibold">Parents check the record, not the school</h3>
                <p className="mt-1.5 leading-relaxed text-muted">
                  Each month parents get an SMS with the days and meals the school recorded, in English, Hindi or Odia. If
                  it&apos;s wrong, one tap sends it to the district auditor. The school can&apos;t see or change the complaint.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14">
          <p className="max-w-3xl leading-relaxed text-muted">
            Under the hood: rotating HMAC codes, device-bound ECDSA keys, an append-only hash-chained log that the database
            itself refuses to edit, and a commit-and-reveal draw for spot-checks. Any sealed class can be exported and
            verified independently.{' '}
            <a href={`${REPO}/blob/main/docs/protocol.md`} className="font-medium text-accent-fg hover:underline">
              Read the protocol
            </a>
          </p>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-faint">
          <span>Upasthiti, formerly AttendSure · MIT licence</span>
          <span>Every name and institution in the demo is fictional.</span>
          <a href={REPO} className="hover:text-fg">
            Source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
