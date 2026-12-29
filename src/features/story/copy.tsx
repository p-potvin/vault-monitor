import type { ReactNode } from 'react';
import type { Lang } from '../../i18n';
import type { ChapterId, Family, StoryModel } from './model';
import type { StoryWords } from './shapes';

export interface Chapter { title: string; body: ReactNode[]; hint?: string; note?: string; alt: string }

const ONE_DAY = { timeZone: 'UTC' } as const;
const utc = (iso: string) => new Date(iso.slice(0, 10));

export function storyWords(lang: Lang): StoryWords {
  const fr = lang === 'qc', locale = fr ? 'fr-CA' : 'en-US';
  const int = new Intl.NumberFormat(locale), percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
  const short = new Intl.NumberFormat(locale, { notation: 'compact', maximumSignificantDigits: 3 });
  const day = new Intl.DateTimeFormat(locale, { ...ONE_DAY, month: 'long', day: 'numeric' });
  const weekday = new Intl.DateTimeFormat(locale, { ...ONE_DAY, weekday: 'long', month: 'long', day: 'numeric' });
  const month = new Intl.DateTimeFormat(locale, { ...ONE_DAY, month: 'short' });
  const plural = (n: number, one: string, many: string) => `${int.format(n)} ${n === 1 || (fr && n === 0) ? one : many}`;
  const family: Record<Family, string> = {
    claude: 'Claude', gemini: 'Gemini', gpt: 'GPT', others: fr ? 'Autres' : 'Others', unnamed: fr ? 'Non indiqué' : 'Not recorded',
  };
  return {
    int: int.format, percent: percent.format, short: short.format, family,
    day: (iso) => day.format(utc(iso)),
    weekday: (iso) => weekday.format(utc(iso)),
    month: (date) => month.format(date),
    hour: fr
      ? (h) => (h === 0 ? 'minuit' : h === 12 ? 'midi' : `${h} h`)
      : (h) => (h === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12} ${h < 12 ? 'am' : 'pm'}`),
    daysInARow: fr ? 'jours de suite' : 'days in a row',
    typed: fr ? 'Tapé' : 'Typed',
    pasted: fr ? 'Collé' : 'Pasted',
    screen: fr ? 'L’écran' : 'The screen',
    entries: (n) => plural(n, fr ? 'entrée' : 'entry', fr ? 'entrées' : 'entries'),
    projects: (n) => plural(n, fr ? 'projet' : 'project', fr ? 'projets' : 'projects'),
    ofAll: (share) => (fr ? `${share} du total` : `${share} of all`),
    characters: (n, perDot) => (fr ? `${n} caractères. Un point en vaut environ ${perDot}.` : `${n} characters. One dot is about ${perDot}.`),
  };
}

export function storyChapter(id: ChapterId, model: StoryModel, words: StoryWords, lang: Lang): Chapter {
  const fr = lang === 'qc', { facts, hands } = model;
  const { int, percent, day, hour } = words;
  const b = (text: string) => <strong>{text}</strong>;
  const quiet = model.hours.length ? model.hours.reduce((best, row) => (row.count < best.count ? row : best)) : undefined;
  const busy = model.hours.length ? model.hours.reduce((best, row) => (row.count > best.count ? row : best)) : undefined;

  switch (id) {
    case 'galaxy': return fr ? {
      title: 'Un point par entrée de travail',
      body: [<>VaultWares a inscrit {b(int(facts.entries))} entrées du {day(facts.first)} au {day(facts.last)}. La série en cours est de {b(int(facts.streak))} jours sans pause.</>],
      hint: 'Faites défiler pour les trier.',
      alt: 'Une spirale de points qui tourne lentement, un par entrée de travail.',
    } : {
      title: 'One dot per work entry',
      body: [<>VaultWares logged {b(int(facts.entries))} entries from {day(facts.first)} to {day(facts.last)}. The current run is {b(int(facts.streak))} days without a gap.</>],
      hint: 'Scroll to sort them.',
      alt: 'A slowly turning spiral of dots, one per work entry.',
    };
    case 'days': return fr ? {
      title: `Aucun jour vide depuis le ${day(facts.streakStart)}`,
      body: [<>Chaque rayon est un jour, et sa longueur montre combien d’entrées il compte. Le plus long est le {day(facts.peak.name)}, avec {b(int(facts.peak.count))} entrées. Un jour typique en compte {b(int(facts.median))}.</>],
      hint: 'Pointez un rayon pour lire son jour.',
      alt: 'Un anneau de rayons, un par jour, aussi longs que le nombre d’entrées du jour.',
    } : {
      title: `No blank day since ${day(facts.streakStart)}`,
      body: [<>Each ray is one day, and its length is how much got logged. The longest is {day(facts.peak.name)}, with {b(int(facts.peak.count))} entries. A typical day has {b(int(facts.median))}.</>],
      hint: 'Point at a ray to read its day.',
      alt: 'A ring of rays, one per day, each as long as that day’s entries.',
    };
    case 'projects': return fr ? {
      title: `${int(model.projects.length)} projets, dont cinq portent ${percent(facts.topShare)} du travail`,
      body: [<>Une grappe par projet. {b(model.projects[0].name)} est la plus grande, avec {b(int(model.projects[0].count))} entrées. General Tasks regroupe le travail sans dépôt à lui.</>],
      alt: 'Des points regroupés en une grappe par projet.',
    } : {
      title: `${int(model.projects.length)} projects, and five carry ${percent(facts.topShare)} of the work`,
      body: [<>One cluster per project. {b(model.projects[0].name)} is the largest, with {b(int(model.projects[0].count))} entries. General Tasks collects work with no repo of its own.</>],
      alt: 'Dots grouped into one cluster per project.',
    };
    case 'models': {
      const share = percent((facts.leader?.count ?? 0) / facts.named), leader = facts.leader ? words.family[facts.leader.name] : '';
      return fr ? {
        title: `${leader} a signé ${share} des entrées qui nomment un modèle`,
        body: [<>{b(int(facts.named))} entrées disent quel modèle a fait le travail. Les {b(int(facts.unnamed))} autres ne le disent pas, donc le vrai partage peut différer. Les noms sont ceux que chaque agent a donnés.</>],
        alt: 'Des points en cinq rangées, une par famille de modèles.',
      } : {
        title: `${leader} signed ${share} of the entries that name a model`,
        body: [<>{b(int(facts.named))} entries say which model did the work. The other {b(int(facts.unnamed))} don’t, so the real split could differ. Names are as each agent reported them.</>],
        alt: 'Dots in five rows, one per model family.',
      };
    }
    case 'hours': return fr ? {
      title: 'Vingt-quatre heures de travail',
      body: [<>Minuit est en haut. L’heure la plus chargée, {hour(busy!.hour)}, compte {b(int(busy!.count))} entrées. La plus calme, {hour(quiet!.hour)}, en compte {b(int(quiet!.count))}.</>],
      note: 'Heure locale si l’entrée l’a notée, UTC sinon.',
      alt: 'Des points empilés autour d’une horloge de 24 heures.',
    } : {
      title: 'Work around the clock',
      body: [<>Midnight is at the top. The busiest hour, {hour(busy!.hour)}, holds {b(int(busy!.count))} entries. The quietest, {hour(quiet!.hour)}, holds {b(int(quiet!.count))}.</>],
      note: 'Local time where the entry recorded it, UTC otherwise.',
      alt: 'Dots stacked around a 24-hour clock.',
    };
    case 'trails': {
      const km = new Intl.NumberFormat(fr ? 'fr-CA' : 'en-US', { maximumFractionDigits: 1 }).format(hands!.mouseKm);
      const paths = int(model.trails.length), when = hands!.pathsTo ? day(hands!.pathsTo) : '';
      return fr ? {
        title: `${km} km de souris`,
        body: [
          <>C’est la distance parcourue depuis le {day(hands!.since)}, avec {b(int(hands!.clicks))} clics et {b(int(hands!.switches))} changements de fenêtre.</>,
          <>Ces tracés sont réels : les {b(paths)} derniers chemins du curseur{when && <>, jusqu’au {when}</>}.</>,
        ],
        alt: 'De vrais tracés du curseur sur le contour de l’écran.',
      } : {
        title: `${km} km of mouse travel`,
        body: [
          <>That is the distance covered since {day(hands!.since)}, across {b(int(hands!.clicks))} clicks and {b(int(hands!.switches))} window switches.</>,
          <>These trails are real: the latest {b(paths)} cursor paths{when && <>, up to {when}</>}.</>,
        ],
        alt: 'Recorded cursor trails on an outline of the screen.',
      };
    }
    case 'pasted': {
      const all = model.typed + model.pasted, pasted = percent(model.pasted / all), typed = percent(model.typed / all), keys = hands!.keysPerEntry;
      return fr ? {
        title: `${pasted} collé, ${typed} tapé`,
        body: [
          <>Le cœur contient chaque caractère tapé depuis le {day(hands!.since)}. Le reste est arrivé par collage.</>,
          <>Le clavier a tout de même reçu {b(int(hands!.keystrokes))} frappes{keys !== undefined && <>, soit environ {b(int(keys))} par entrée inscrite dans la même période</>}.</>,
        ],
        note: facts.undated ? `Les projets, modèles et heures comptent aussi des entrées plus anciennes ou sans date (${int(facts.undated)}).` : undefined,
        alt: 'Un disque de points : les caractères tapés au centre, les collés autour.',
      } : {
        title: `${pasted} pasted, ${typed} typed`,
        body: [
          <>The core is every character typed since {day(hands!.since)}. The rest arrived by paste.</>,
          <>The keyboard still took {b(int(hands!.keystrokes))} keystrokes{keys !== undefined && <>, about {b(int(keys))} for each entry logged over the same period</>}.</>,
        ],
        note: facts.undated ? `Projects, models and hours also count older or undated entries (${int(facts.undated)}).` : undefined,
        alt: 'A disc of dots with typed characters at the core and pasted ones around it.',
      };
    }
  }
}
