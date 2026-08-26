import { Component, type ReactNode } from 'react';

import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { Screen } from './Screen';

type Props = { children: ReactNode };
type State = { error: Error | null };

// App-wide error boundary: catches render/runtime errors anywhere in the tree and
// shows a recoverable fallback instead of a white screen (Phase 8 reliability). This
// is the single place to wire a crash reporter (e.g. Sentry) once one is approved.
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error): void {
    // Surface the crash to the console for now; route to a reporter when added.
    console.error('Unhandled error', error);
  }

  reset = (): void => {
    this.setState({ error: null });
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (error) {
      return (
        <Screen>
          <EmptyState
            title="Something went wrong"
            message={error.message || 'An unexpected error occurred. Please try again.'}
            action={<Button title="Try again" onPress={this.reset} />}
          />
        </Screen>
      );
    }
    return this.props.children;
  }
}
