import { Component } from "react";

/**
 * Catches render errors from in-progress or invalid schemas in live previews.
 */
export class PreviewBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="weavo-schema-preview-error">
          Preview error: {this.state.error.message}
        </div>
      );
    }
    return this.props.children;
  }
}

export default PreviewBoundary;
