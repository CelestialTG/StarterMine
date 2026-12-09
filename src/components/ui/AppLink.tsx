import { Link, type LinkProps } from 'react-router-dom';

/**
 * Ссылка с плавным переходом между страницами (View Transitions API).
 * Браузеры без поддержки переходят мгновенно — без ошибок.
 */
export function AppLink(props: LinkProps) {
  return <Link {...props} viewTransition />;
}
