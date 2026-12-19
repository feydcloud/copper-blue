import type { ReactNode, SVGProps } from 'react';

/**
 * Browser stand-in for `react-native-svg`, used only by the body diagram library (see
 * metro.config.js). The real package passes touch props to SVG elements that React DOM rejects,
 * which fills the console with errors. Phones never load this file.
 */

interface NativeProps {
  accessible?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}

type SvgShimProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & NativeProps & { children?: ReactNode };

export default function Svg({ accessible, accessibilityLabel, onPress, ...props }: SvgShimProps) {
  return <svg {...props} role="img" aria-label={accessibilityLabel} onClick={onPress} />;
}

type PathShimProps = Omit<SVGProps<SVGPathElement>, 'ref'> & NativeProps;

export function Path({ accessible, accessibilityLabel, onPress, ...props }: PathShimProps) {
  return <path {...props} aria-label={accessibilityLabel} onClick={onPress} />;
}

export function G(props: Omit<SVGProps<SVGGElement>, 'ref'>) {
  return <g {...props} />;
}
