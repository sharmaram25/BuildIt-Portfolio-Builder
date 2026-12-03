import {
  FaGithub, FaLinkedin, FaXTwitter, FaInstagram, FaDribbble, FaBehance, FaYoutube, FaMedium,
  FaDev, FaStackOverflow, FaCodepen, FaTiktok, FaFacebook, FaMastodon, FaThreads, FaBluesky,
  FaSpotify, FaSoundcloud, FaFigma, FaVimeoV, FaPinterest, FaGitlab, FaTwitch, FaDiscord,
  FaWhatsapp, FaTelegram, FaKaggle, FaResearchgate, FaOrcid, FaGoogleScholar,
} from 'react-icons/fa6';
import {
  LuCode, LuPenTool, LuCamera, LuChartLine, LuMegaphone, LuPalette, LuLayers, LuSearch, LuGlobe,
  LuSmartphone, LuBriefcase, LuGraduationCap, LuBookOpen, LuHeart, LuStar, LuZap, LuShield, LuUsers,
  LuTarget, LuRocket, LuCompass, LuBoxes, LuDatabase, LuCloud, LuCpu, LuTerminal, LuBrush, LuFilm,
  LuMic, LuMusic, LuTrendingUp, LuHandshake, LuLightbulb, LuWrench, LuShoppingBag, LuFeather,
  LuLanguages, LuScale, LuStethoscope, LuBuilding2, LuLeaf, LuCoffee, LuMail, LuLink, LuMapPin, LuPhone,
} from 'react-icons/lu';

export const SOCIAL_PLATFORMS = {
  github: { label: 'GitHub', icon: FaGithub },
  linkedin: { label: 'LinkedIn', icon: FaLinkedin },
  x: { label: 'X (Twitter)', icon: FaXTwitter },
  bluesky: { label: 'Bluesky', icon: FaBluesky },
  mastodon: { label: 'Mastodon', icon: FaMastodon },
  threads: { label: 'Threads', icon: FaThreads },
  instagram: { label: 'Instagram', icon: FaInstagram },
  dribbble: { label: 'Dribbble', icon: FaDribbble },
  behance: { label: 'Behance', icon: FaBehance },
  figma: { label: 'Figma', icon: FaFigma },
  youtube: { label: 'YouTube', icon: FaYoutube },
  vimeo: { label: 'Vimeo', icon: FaVimeoV },
  tiktok: { label: 'TikTok', icon: FaTiktok },
  twitch: { label: 'Twitch', icon: FaTwitch },
  medium: { label: 'Medium', icon: FaMedium },
  dev: { label: 'DEV', icon: FaDev },
  stackoverflow: { label: 'Stack Overflow', icon: FaStackOverflow },
  gitlab: { label: 'GitLab', icon: FaGitlab },
  codepen: { label: 'CodePen', icon: FaCodepen },
  kaggle: { label: 'Kaggle', icon: FaKaggle },
  scholar: { label: 'Google Scholar', icon: FaGoogleScholar },
  orcid: { label: 'ORCID', icon: FaOrcid },
  researchgate: { label: 'ResearchGate', icon: FaResearchgate },
  spotify: { label: 'Spotify', icon: FaSpotify },
  soundcloud: { label: 'SoundCloud', icon: FaSoundcloud },
  pinterest: { label: 'Pinterest', icon: FaPinterest },
  facebook: { label: 'Facebook', icon: FaFacebook },
  discord: { label: 'Discord', icon: FaDiscord },
  whatsapp: { label: 'WhatsApp', icon: FaWhatsapp },
  telegram: { label: 'Telegram', icon: FaTelegram },
  email: { label: 'Email', icon: LuMail },
  website: { label: 'Website', icon: LuGlobe },
  other: { label: 'Other link', icon: LuLink },
};

/** Guess the platform from a pasted URL so users don't have to pick it. */
export function detectPlatform(url = '') {
  const u = url.toLowerCase();
  const map = [
    ['github.com', 'github'], ['linkedin.com', 'linkedin'], ['x.com', 'x'], ['twitter.com', 'x'],
    ['bsky.app', 'bluesky'], ['threads.net', 'threads'], ['instagram.com', 'instagram'],
    ['dribbble.com', 'dribbble'], ['behance.net', 'behance'], ['figma.com', 'figma'],
    ['youtube.com', 'youtube'], ['youtu.be', 'youtube'], ['vimeo.com', 'vimeo'], ['tiktok.com', 'tiktok'],
    ['twitch.tv', 'twitch'], ['medium.com', 'medium'], ['dev.to', 'dev'], ['stackoverflow.com', 'stackoverflow'],
    ['gitlab.com', 'gitlab'], ['codepen.io', 'codepen'], ['kaggle.com', 'kaggle'], ['scholar.google', 'scholar'],
    ['orcid.org', 'orcid'], ['researchgate.net', 'researchgate'], ['spotify.com', 'spotify'],
    ['soundcloud.com', 'soundcloud'], ['pinterest.', 'pinterest'], ['facebook.com', 'facebook'],
    ['discord.', 'discord'], ['wa.me', 'whatsapp'], ['t.me', 'telegram'], ['mailto:', 'email'],
  ];
  for (const [needle, id] of map) if (u.includes(needle)) return id;
  if (/@/.test(u) && !u.startsWith('http')) return 'email';
  if (/mastodon|@\w+@/.test(u)) return 'mastodon';
  return null;
}

export const SERVICE_ICONS = {
  none: { label: 'No icon', icon: null },
  code: { label: 'Code', icon: LuCode },
  terminal: { label: 'Terminal', icon: LuTerminal },
  cpu: { label: 'Hardware', icon: LuCpu },
  database: { label: 'Data', icon: LuDatabase },
  cloud: { label: 'Cloud', icon: LuCloud },
  smartphone: { label: 'Mobile', icon: LuSmartphone },
  globe: { label: 'Web', icon: LuGlobe },
  search: { label: 'Search / SEO', icon: LuSearch },
  layers: { label: 'Layers', icon: LuLayers },
  boxes: { label: 'Systems', icon: LuBoxes },
  pen: { label: 'Design', icon: LuPenTool },
  palette: { label: 'Palette', icon: LuPalette },
  brush: { label: 'Illustration', icon: LuBrush },
  camera: { label: 'Photography', icon: LuCamera },
  film: { label: 'Film', icon: LuFilm },
  mic: { label: 'Audio', icon: LuMic },
  music: { label: 'Music', icon: LuMusic },
  feather: { label: 'Writing', icon: LuFeather },
  book: { label: 'Teaching', icon: LuBookOpen },
  languages: { label: 'Languages', icon: LuLanguages },
  chart: { label: 'Analytics', icon: LuChartLine },
  trending: { label: 'Growth', icon: LuTrendingUp },
  megaphone: { label: 'Marketing', icon: LuMegaphone },
  target: { label: 'Strategy', icon: LuTarget },
  compass: { label: 'Direction', icon: LuCompass },
  lightbulb: { label: 'Ideas', icon: LuLightbulb },
  rocket: { label: 'Launch', icon: LuRocket },
  zap: { label: 'Speed', icon: LuZap },
  shield: { label: 'Security', icon: LuShield },
  wrench: { label: 'Maintenance', icon: LuWrench },
  users: { label: 'Team', icon: LuUsers },
  handshake: { label: 'Partnership', icon: LuHandshake },
  briefcase: { label: 'Business', icon: LuBriefcase },
  building: { label: 'Corporate', icon: LuBuilding2 },
  scale: { label: 'Legal', icon: LuScale },
  stethoscope: { label: 'Health', icon: LuStethoscope },
  graduation: { label: 'Education', icon: LuGraduationCap },
  shopping: { label: 'Commerce', icon: LuShoppingBag },
  leaf: { label: 'Sustainability', icon: LuLeaf },
  coffee: { label: 'Coffee', icon: LuCoffee },
  heart: { label: 'Care', icon: LuHeart },
  star: { label: 'Star', icon: LuStar },
};

export const CONTACT_ICONS = { mail: LuMail, phone: LuPhone, pin: LuMapPin, globe: LuGlobe };
