import { PageHead } from '../components/page'
import { Icon } from '../components/ui'
import { Link, useTitle } from '../router'

export default function NotFoundPage() {
  useTitle('Page Not Found — Fieldworks Engineering')
  return (
    <PageHead
      title="Page Not Found"
      lead="Nothing on this line. The page you’re after has moved or never existed. The robots are still running, though."
    >
      <div className="page-head__actions">
        <Link className="btn btn--ink btn--lg" href="/">
          Back To Home <Icon.Arrow width={16} height={16} />
        </Link>
        <Link className="btn btn--ghost btn--lg" href="/applications">
          See Applications
        </Link>
      </div>
    </PageHead>
  )
}
