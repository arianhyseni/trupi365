import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="section gutter">
      <title>Faqja nuk u gjet, Trupi365</title>
      <div className="container">
        <h1 className="title">Kjo faqe nuk u gjet</h1>
        <p className="lead">Ndoshta adresa ka një gabim, ose faqja nuk është gati ende.</p>
        <p><Link to="/">Kthehu te fillimi</Link></p>
      </div>
    </section>
  );
}
