import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { PageHead } from '../components/page'
import { Icon } from '../components/ui'
import { APPLICATIONS, titleCase } from '../content/applications'
import { SITE } from '../site'

/* ------------------------------------------------------------------ */
/* the questions                                                        */
/* ------------------------------------------------------------------ */

const INDUSTRIES = [
  'Food & beverage',
  'Consumer goods',
  'Automotive',
  'Metal fabrication & machining',
  'Plastics & packaging',
  'Pharma & medical device',
  'Electronics',
  'Warehousing & 3PL',
  'Other',
]

const APP_OPTIONS = [
  ...APPLICATIONS.map((a) => ({ value: a.slug, label: titleCase(a.t) })),
  { value: 'other', label: 'Something Else' },
  { value: 'unsure', label: 'Not Sure Yet' },
]

const PLANS = [
  { value: 'output', label: 'Output-Based' },
  { value: 'subscription', label: 'Subscription' },
  { value: 'turnkey', label: 'Turnkey' },
  { value: 'unsure', label: 'Help Me Choose' },
]

/** Each step of the form and the fields that count as "answered" for it. */
const STEPS = [
  { id: 'you', t: 'About You', hint: 'So the right engineer can reach you.', req: ['name', 'email', 'company'] },
  { id: 'site', t: 'The Site', hint: 'Where the job runs and how often.', req: ['location', 'industry'] },
  { id: 'job', t: 'The Job', hint: 'What you want a robot to take over.', req: ['job'] },
  { id: 'timing', t: 'Timing & Budget', hint: 'Helps us size the first call.', req: ['timeline', 'model'] },
  { id: 'visit', t: 'The Visit', hint: 'When we can walk the floor.', req: ['consent'] },
] as const

const REQUIRED: string[] = STEPS.flatMap((s) => s.req)

/* ------------------------------------------------------------------ */

export default function BookVisitPage() {
  const form = useRef<HTMLFormElement>(null)
  const [answered, setAnswered] = useState<Set<string>>(() => new Set())
  const [draft, setDraft] = useState('')
  const [today, setToday] = useState('')

  useEffect(() => {
    const date = new Date()
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
    setToday(date.toISOString().slice(0, 10))
    const query = new URLSearchParams(location.search)
    for (const [name, value] of [
      ['apps', query.get('app')],
      ['model', query.get('plan')],
    ]) {
      const inputs = form.current?.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)
      inputs?.forEach((input) => {
        if (input.value === value) input.checked = true
      })
    }
    recount()
  }, [])

  const recount = () => {
    if (!form.current) return
    setDraft('')
    const fd = new FormData(form.current)
    setAnswered(new Set(REQUIRED.filter((n) => String(fd.get(n) ?? '').trim() !== '')))
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fields = Array.from(
      e.currentTarget.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, textarea, select'),
    )
    const lines = fields.flatMap((field) => {
      if (!field.value.trim()) return []
      if (field instanceof HTMLInputElement && ['checkbox', 'radio'].includes(field.type)) {
        if (!field.checked) return []
        if (field.name === 'consent') return ['Fieldworks may contact me about this request.']
        const label = field.closest('fieldset')?.querySelector('legend')?.firstChild?.textContent?.replace(/\?$/, '')
        return [`${label}: ${field.nextElementSibling?.textContent}`]
      }
      return [
        `${field
          .closest('label')
          ?.querySelector('span')
          ?.firstChild?.textContent?.replace(/\s*\*?\s*$/, '')}: ${field.value.trim()}`,
      ]
    })
    setDraft(lines.join('\n'))
    requestAnimationFrame(() => document.getElementById('request')?.focus())
  }

  const pct = Math.round((answered.size / REQUIRED.length) * 100)

  return (
    <>
      <PageHead
        title="Book A Visit"
        lead="Prepare a site visit request for an engineer. Review the details before sharing them. Fields marked with * are required."
      />

      <section className="section book">
        <div className="wrap book__grid">
          <form ref={form} className="book__form" onSubmit={submit} onChange={recount} method="post">
            <Step n={1} id="you">
              <div className="form__row">
                <Field label="Name *" name="name" autoComplete="name" required />
                <Field label="Work Email *" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="form__row">
                <Field label="Company *" name="company" autoComplete="organization" required />
                <Field
                  label="Your Role"
                  name="role"
                  autoComplete="organization-title"
                  placeholder="Plant manager, CI lead…"
                />
              </div>
              <div className="form__row">
                <Field label="Phone" name="phone" type="tel" autoComplete="tel" optional />
              </div>
            </Step>

            <Step n={2} id="site">
              <div className="form__row">
                <Field
                  label="Plant Location *"
                  name="location"
                  placeholder="City, state"
                  autoComplete="address-level2"
                  required
                />
                <label className="field">
                  <span className="mono">Industry *</span>
                  <select name="industry" required defaultValue="">
                    <option value="" disabled>
                      Choose one
                    </option>
                    {INDUSTRIES.map((i) => (
                      <option key={i}>{i}</option>
                    ))}
                  </select>
                </label>
              </div>
              <Choices
                legend="Site Type"
                name="siteType"
                options={[
                  { value: 'factory', label: 'Factory' },
                  { value: 'warehouse', label: 'Warehouse Or DC' },
                  { value: 'both', label: 'Both' },
                ]}
              />
              <Choices
                legend="Shifts On This Job"
                name="shifts"
                options={[
                  { value: '1', label: '1 Shift' },
                  { value: '2', label: '2 Shifts' },
                  { value: '3', label: '3 Shifts / 24×7' },
                ]}
              />
            </Step>

            <Step n={3} id="job">
              <Choices legend="Which Applications?" note="Pick any that apply" name="apps" multiple options={APP_OPTIONS} />
              <label className="field">
                <span className="mono">The Job *</span>
                <textarea
                  name="job"
                  rows={5}
                  required
                  placeholder="What’s the task, what are the parts or products, and what’s the rate today? What makes it hard to staff?"
                />
              </label>
              <div className="form__row">
                <label className="field">
                  <span className="mono">
                    Heaviest Part Or Case <i>Optional</i>
                  </span>
                  <select name="weight" defaultValue="">
                    <option value="">Not sure</option>
                    <option>Under 1 kg</option>
                    <option>1–5 kg</option>
                    <option>5–20 kg</option>
                    <option>20–50 kg</option>
                    <option>Over 50 kg</option>
                  </select>
                </label>
                <Field label="Current Rate" name="rate" placeholder="e.g. 600 cases / hour" optional />
              </div>
              <div className="form__row">
                <Field label="People On The Job, Per Shift" name="crew" type="number" min={0} inputMode="numeric" optional />
                <Field label="SKUs Or Part Numbers" name="skus" placeholder="e.g. 12, changes weekly" optional />
              </div>
              <Choices
                legend="Automation On Site Today"
                name="existing"
                options={[
                  { value: 'none', label: 'None Yet' },
                  { value: 'some', label: 'A Few Machines' },
                  { value: 'lots', label: 'Robots Already Running' },
                ]}
              />
            </Step>

            <Step n={4} id="timing">
              <Choices
                legend="When Do You Want It Running?"
                name="timeline"
                options={[
                  { value: 'exploring', label: 'Just Exploring' },
                  { value: '12m', label: 'Within 12 Months' },
                  { value: '6m', label: 'Within 6 Months' },
                  { value: '3m', label: 'Within 3 Months' },
                ]}
              />
              <Choices legend="How Would You Like To Pay?" name="model" options={PLANS} />
              <p className="book__aside-note">
                Not sure what these mean? See{' '}
                <a href="/pricing" target="_blank" rel="noopener" className="link">
                  how pricing works
                </a>
                . You can change your mind after the visit.
              </p>
              <Choices
                legend="Is There Budget For This?"
                name="budget"
                options={[
                  { value: 'approved', label: 'Approved' },
                  { value: 'planning', label: 'In Next Year’s Plan' },
                  { value: 'no', label: 'Not Yet' },
                ]}
              />
            </Step>

            <Step n={5} id="visit">
              <div className="form__row">
                <Field label="Earliest Week For A Visit" name="week" type="date" min={today} optional />
                <Field label="Link To A Line Video" name="video" type="url" placeholder="https://" optional />
              </div>
              <Choices
                legend="Best Time On Site"
                name="time"
                options={[
                  { value: 'morning', label: 'Morning' },
                  { value: 'afternoon', label: 'Afternoon' },
                  { value: 'either', label: 'Either' },
                  { value: 'night', label: 'During Night Shift' },
                ]}
              />
              <label className="field">
                <span className="mono">
                  Anything We Should Know <i>Optional</i>
                </span>
                <textarea
                  name="notes"
                  rows={3}
                  placeholder="PPE, site access, an NDA to sign first, who else should be on the walk…"
                />
              </label>
              <label className="consent">
                <input type="checkbox" name="consent" required />
                <span className="consent__box" aria-hidden="true">
                  <Icon.Check width={14} height={14} />
                </span>
                <span>
                  * Fieldworks can contact me about this request. We handle your details as described in our{' '}
                  <a href="/privacy" target="_blank" rel="noopener" className="link">
                    privacy policy
                  </a>
                  .
                </span>
              </label>
            </Step>

            <div className="book__submit">
              <button className="btn btn--ink btn--lg" type="submit">
                Review My Request <Icon.Arrow width={16} height={16} />
              </button>
              <span className="muted">Your details stay in this browser until you share them.</span>
            </div>
            {draft && (
              <section id="request" className="form-card request" tabIndex={-1}>
                <h2 className="h3">Your Visit Request</h2>
                <p>Nothing has been sent. Save a copy to share with your engineer.</p>
                <pre>{draft}</pre>
                <div className="page-head__actions">
                  {!SITE.email.endsWith('.example') && (
                    <a
                      className="btn btn--ink"
                      href={`mailto:${SITE.email}?subject=Site%20visit&body=${encodeURIComponent(draft)}`}
                    >
                      Open Email Draft
                    </a>
                  )}
                  <a
                    className="btn btn--ghost"
                    href={`data:text/plain;charset=utf-8,${encodeURIComponent(draft)}`}
                    download="fieldworks-visit.txt"
                  >
                    Save Request
                  </a>
                </div>
              </section>
            )}
          </form>

          <aside className="book__aside">
            <div className="book__panel">
              <div className="meter__top">
                <span className="meter__value book__pct">
                  {pct}
                  <small>%</small>
                </span>
                <span className="mono muted">Request Complete</span>
              </div>
              <div
                className="meter__track"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Request complete"
              >
                <div className="meter__fill book__fill" style={{ transform: `scaleX(${pct / 100})` }} />
              </div>
              <ol className="book__steps">
                {STEPS.map((s, i) => {
                  const done = s.req.every((r) => answered.has(r))
                  return (
                    <li key={s.id} className={done ? 'is-done' : ''}>
                      <a href={`#${s.id}`}>
                        <span className="book__tick" aria-hidden="true">
                          {done ? <Icon.Check width={12} height={12} /> : <span className="mono">0{i + 1}</span>}
                        </span>
                        {s.t}
                        <span className="sr-only">{done ? ' (done)' : ''}</span>
                      </a>
                    </li>
                  )
                })}
              </ol>
            </div>
            <div className="book__panel book__panel--plain">
              <h2 className="h3">After You Share Your Request</h2>
              <ol className="next">
                {[
                  'An engineer reads your request and replies within one business day.',
                  'A 30-minute call to size the job and the payback.',
                  'A site walk, usually within the week. No charge, no obligation.',
                ].map((s, i) => (
                  <li key={s}>
                    <span className="mono">0{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              {!SITE.email.endsWith('.example') && (
                <p className="contact__mail">
                  Rather write?{' '}
                  <a href={`mailto:${SITE.email}`} className="link">
                    {SITE.email}
                  </a>
                </p>
              )}
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* pieces                                                               */
/* ------------------------------------------------------------------ */

function Step({ n, id, children }: { n: number; id: (typeof STEPS)[number]['id']; children: ReactNode }) {
  const s = STEPS[n - 1]
  return (
    <fieldset className="book__step form-card" id={id} aria-labelledby={`${id}-title`}>
      <div className="book__step-head">
        <span className="mono signal">0{n}</span>
        <h2 className="h3" id={`${id}-title`}>
          {s.t}
        </h2>
        <span className="muted">{s.hint}</span>
      </div>
      <div className="form">{children}</div>
    </fieldset>
  )
}

function Field({ label, optional, ...rest }: { label: string; optional?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span className="mono">
        {label} {optional && <i>Optional</i>}
      </span>
      <input {...rest} />
    </label>
  )
}

function Choices({
  legend,
  note,
  name,
  options,
  multiple = false,
}: {
  legend: string
  note?: string
  name: string
  options: { value: string; label: string }[]
  multiple?: boolean
}) {
  return (
    <fieldset className="choices">
      <legend className="mono">
        {legend}
        {REQUIRED.includes(name) && ' *'} {note && <i>{note}</i>}
      </legend>
      <div className="choices__row">
        {options.map((o) => (
          <label className="chip" key={o.value}>
            <input type={multiple ? 'checkbox' : 'radio'} name={name} value={o.value} required={REQUIRED.includes(name)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
