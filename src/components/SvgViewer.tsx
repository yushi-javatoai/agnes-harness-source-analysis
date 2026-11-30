import { useState } from 'react';
import { Button, Segmented } from 'antd';
import { CompressOutlined, ExpandOutlined, LinkOutlined } from '@ant-design/icons';

export function SvgViewer({ src, title }: { src: string; title: string }) {
  const [zoom, setZoom] = useState('100');
  const value = Number(zoom);

  return (
    <div className="svg-viewer">
      <div className="svg-viewer__bar">
        <span className="svg-viewer__title">{title}</span>
        <div className="svg-viewer__tools">
          <Segmented
            size="small"
            value={zoom}
            options={['75', '100', '125', '150']}
            onChange={(next) => setZoom(String(next))}
            aria-label="缩放原始视图"
          />
          <Button
            size="small"
            icon={<ExpandOutlined />}
            onClick={() => setZoom(String(Math.min(value + 25, 200)))}
            aria-label="放大"
          />
          <Button
            size="small"
            icon={<CompressOutlined />}
            onClick={() => setZoom(String(Math.max(value - 25, 50)))}
            aria-label="缩小"
          />
          <Button size="small" icon={<LinkOutlined />} href={src} target="_blank" rel="noreferrer">
            新窗口
          </Button>
        </div>
      </div>
      <div className="svg-viewer__stage">
        <img
          src={src}
          alt={`${title} 的原始 SVG 视图`}
          style={{ width: `${value}%`, minWidth: 980 }}
        />
      </div>
    </div>
  );
}
