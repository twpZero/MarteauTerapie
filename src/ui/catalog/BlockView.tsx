import Markdown from 'react-markdown';
import type { Block } from '@/modules/catalog';
import { GameFrame } from './GameFrame';
import { PdfBlock } from './PdfBlock';

/** YouTube links become privacy-friendly embeds; other URLs play natively. */
function youtubeId(url: string): string | undefined {
  const m = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/.exec(url);
  return m?.[1];
}

export function BlockView({ block }: { block: Block }) {
  if (block.type === 'text') {
    return (
      <div className="prose">
        <Markdown>{block.markdown}</Markdown>
      </div>
    );
  }
  if (block.type === 'game') {
    return <GameFrame title={block.title} html={block.html} height={block.height} />;
  }
  if (block.type === 'pdf') return <PdfBlock attachment={block.attachment} title={block.title} />;
  const yt = youtubeId(block.url);
  return (
    <figure className="video">
      {yt ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${yt}`}
          title={block.title ?? 'Video'}
          allow="encrypted-media; picture-in-picture"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-presentation"
        />
      ) : (
        <video src={block.url} controls preload="metadata" />
      )}
      {block.title && <figcaption>{block.title}</figcaption>}
    </figure>
  );
}
