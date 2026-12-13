import { useEffect, useState } from 'react';

type Props = {
  domain: string;
  /** 当前标签页的真实图标（chrome.tabs.favIconUrl）；没有时用首字母块。 */
  src?: string;
  size?: number;
};

const HUES = [212, 262, 150, 12, 330, 40, 186, 300];

function hueOf(domain: string): number {
  let hash = 0;
  for (let i = 0; i < domain.length; i += 1) {
    hash = (hash * 31 + domain.charCodeAt(i)) % 360;
  }
  return HUES[hash % HUES.length];
}

/** 站点图标：优先真实 favicon，失败或缺失时回落到「首字母 + 域名色相」块（不联网）。 */
export default function SiteFavicon({ domain, src, size = 26 }: Props) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const host = domain.replace(/^www\./, '');
  const letter = (host.charAt(0) || '?').toUpperCase();

  if (src && !failed) {
    return (
      <img
        className="favicon"
        src={src}
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        onError={() => setFailed(true)}
      />
    );
  }

  const hue = hueOf(host);
  return (
    <span
      className="favicon favicon--fallback"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        background: `hsl(${hue} 42% 24%)`,
        color: `hsl(${hue} 78% 82%)`,
        fontSize: Math.round(size * 0.46),
      }}
    >
      {letter}
    </span>
  );
}
