import { Component, type ReactNode } from 'react';

// Last line of defence (spec 015 AC-21): a crash shows a calm restart screen, never a blank page.
// No error details are shown or logged: they could contain what the user said.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  restart = () => {
    try { sessionStorage.clear(); } catch { /* storage blocked */ }
    location.reload();
  };
  render() {
    if (!this.state.failed) return this.props.children;
    const hi = document.documentElement.lang === 'hi';
    return (
      <main role="alert" className="grid h-app place-items-center p-6 text-center">
        <div className="max-w-sm space-y-4">
          <p className="font-serif text-2xl text-ink">{hi ? 'कुछ गड़बड़ हो गई' : 'Something went wrong'}</p>
          <p className="text-sm text-ink-muted">{hi ? 'आपकी कोई जानकारी भेजी नहीं गई। फिर से शुरू करें।' : 'Nothing was sent anywhere. Please start again.'}</p>
          <button onClick={this.restart} className="rounded-full bg-ink px-6 py-3 font-semibold text-cream">{hi ? 'फिर से शुरू करें' : 'Start again'}</button>
        </div>
      </main>
    );
  }
}
