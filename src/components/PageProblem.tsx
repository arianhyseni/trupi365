import { Component, type ReactNode } from 'react';
import { t } from '../i18n';

interface Props {
  /** The page shown now. Going to another one tries again. */
  page: string;
  children: ReactNode;
}

/** Shows a message in place of a page that could not open, instead of leaving the whole site blank. */
export class PageProblem extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(before: Props) {
    if (this.state.failed && before.page !== this.props.page) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="section gutter">
        <div className="container">
          <h1 className="title">{t('Faqja nuk u hap')}</h1>
          <p className="lead">{t('Diçka shkoi keq. Kontrollo internetin dhe provo përsëri.')}</p>
          <p style={{ marginTop: 24 }}><button type="button" className="button button--accent" onClick={() => location.reload()}>{t('Provo përsëri')}</button></p>
        </div>
      </section>
    );
  }
}
