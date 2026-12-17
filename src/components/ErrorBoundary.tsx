import { Component, type ErrorInfo, type ReactNode } from 'react';
import { DevSettings, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { zh } from '@/i18n/zh';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';

type Props = { children: ReactNode };
type State = { error: Error | null; reloadHint: boolean };
type BoundaryProps = Props & { styles: typeof staticStyles };

class ErrorBoundaryView extends Component<BoundaryProps, State> {
  state: State = { error: null, reloadHint: false };

  static getDerivedStateFromError(error: Error): State {
    return { error, reloadHint: false };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('未捕获的界面错误', error, info.componentStack);
  }

  private restart = (): void => {
    try {
      DevSettings.reload();
    } catch {
      this.setState({ reloadHint: true });
    }
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }
    return (
      <SafeAreaView style={this.props.styles.safe}>
        <View style={this.props.styles.content}>
          <Text style={this.props.styles.title}>{zh.errors.title}</Text>
          <Text style={this.props.styles.message}>{this.state.error.message}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={this.restart}
            style={this.props.styles.button}
          >
            <Text style={this.props.styles.buttonText}>{zh.errors.restart}</Text>
          </Pressable>
          {this.state.reloadHint ? (
            <Text style={this.props.styles.message}>{zh.errors.manualRestart}</Text>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }
}

export function ErrorBoundary({ children }: Props) {
  const { styles } = useThemedStyles(staticStyles);
  return <ErrorBoundaryView styles={styles}>{children}</ErrorBoundaryView>;
}

const staticStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: space.xxl,
    gap: space.lg,
  },
  title: { ...type.title, color: colors.text },
  message: { ...type.micro, color: colors.textMute },
  button: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: stroke.hair,
    borderColor: colors.primary,
    borderRadius: radius.md,
  },
  buttonText: { ...type.small, color: colors.primary },
});
