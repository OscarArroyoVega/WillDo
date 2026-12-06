import { Link } from 'react-router-dom';
export default function LandingPage() {
  return (
    <div className="cover">
      <header>
        <Link className="wordmark" to="/">
          WillDo
        </Link>
        <Link className="quiet" to="/login">
          Log in ↗
        </Link>
      </header>
      <main>
        <div className="cover-copy">
          <h1>
            From source
            <br />
            to <em>decision.</em>
          </h1>
          <p>
            Bring your documents and data into one project. Ask questions, check the evidence, and
            turn an answer into a brief, deck, or email.
          </p>
          <Link className="cover-action" to="/signup">
            Create a project <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="cover-art" aria-hidden="true">
          <div className="contours">
            {Array.from({ length: 15 }, (_, i) => (
              <i key={i} style={{ '--i': i }} />
            ))}
          </div>
          <div className="cover-disc" />
        </div>
      </main>
      <footer>
        <span>Project workspace</span>
        <span>Sources &nbsp; / &nbsp; Chat &nbsp; / &nbsp; Outputs</span>
      </footer>
    </div>
  );
}
