import { Component } from 'react';
import { clearState } from './storage.js';

/** Last line of defence: if rendering throws, offer a reset instead of a blank page. */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  reset = () => {
    clearState();
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="crash" role="alert">
        <h1>Something went wrong</h1>
        <p>The app hit an error, possibly from a saved palette it couldn’t read. Resetting clears the saved palette and starts fresh.</p>
        <button className="btn primary" onClick={this.reset}>Reset and reload</button>
      </main>
    );
  }
}
