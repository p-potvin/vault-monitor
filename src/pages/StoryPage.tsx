import { useEffect, useMemo, useRef, useState } from 'react';
import { DotStage } from '../features/story/DotStage';
import { storyChapter, storyWords } from '../features/story/copy';
import { buildStory, chaptersOf, type StoryModel } from '../features/story/model';
import '../features/story/story.css';
import { useLangState } from '../i18n';
import { useInputTrackerData, useWorkImpactData } from '../useData';

/** Everything the tracker holds, as in Personal Stats. */
const ALL_HOURS = 24 * 365 * 20;

export function StoryPage({ setLoading }: { setLoading?: (loading: boolean) => void }) {
  const [lang] = useLangState();
  const work = useWorkImpactData();
  const input = useInputTrackerData(ALL_HOURS);
  const loading = work.loading || input.loading;
  useEffect(() => setLoading?.(loading), [loading, setLoading]);

  // Without the tracker the story is shorter; without work entries there is none.
  const model = useMemo(() => (work.data && !input.loading ? buildStory(work.data, input.data) : null), [work.data, input.data, input.loading]);
  if (loading) return null;
  if (!model) return <div className="page-state error-line">{work.error || (lang === 'qc' ? 'Aucune entrée de travail' : 'No work entries')}</div>;
  return <Story model={model} />;
}

function Story({ model }: { model: StoryModel }) {
  const [lang] = useLangState();
  const [current, setCurrent] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const words = useMemo(() => storyWords(lang), [lang]);
  const ids = useMemo(() => chaptersOf(model), [model]);
  const chapters = useMemo(() => ids.map((id) => storyChapter(id, model, words, lang)), [ids, model, words, lang]);

  // The chapter that crosses the middle of the window is the one the dots show.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.chapter));
    }, { rootMargin: '-48% 0px -48% 0px' });
    root.current?.querySelectorAll('[data-chapter]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [ids]);

  const shown = Math.min(current, ids.length - 1);
  return (
    <div className="story" ref={root}>
      <DotStage model={model} chapter={ids[shown]} words={words} alt={chapters[shown].alt} />
      <div className="story-chapters">
        {chapters.map((chapter, i) => {
          const Title = i === 0 ? 'h1' : 'h2';
          return (
            <section key={ids[i]} className="story-chapter" data-chapter={i}>
              <div className="story-card">
                <Title>{chapter.title}</Title>
                {chapter.body.map((paragraph, n) => <p key={n}>{paragraph}</p>)}
                {chapter.hint ? <p className="story-hint">{chapter.hint}</p> : null}
                {chapter.note ? <p className="story-note">{chapter.note}</p> : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
