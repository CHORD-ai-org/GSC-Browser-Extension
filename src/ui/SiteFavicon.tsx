import { useEffect, useState } from 'react';

type Props = {
  domain: string;
  /** 当前标签页的真实图标（chrome.tabs.favIconUrl）；没有时用首字母块。 */
  src?: string;
  size?: number;
};

/**
 * 站点图标：优先真实 favicon（由 CSS 去色），失败或缺失时回落到中性玻璃首字母块。
 * 黑白主题下不再用域名色相——那会变成整屏唯一的彩色元素。
 */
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

  return (
    <span
      className="favicon favicon--fallback"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.46) }}
    >
      {letter}
    </span>
  );
}
