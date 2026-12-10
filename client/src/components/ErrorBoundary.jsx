import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="panel center">
        <h2>Something went wrong</h2>
        <button className="btn btn-primary" onClick={() => window.location.assign("/")}>
          Reload app
        </button>
      </div>
    );
  }
}
