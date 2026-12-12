import { Source } from './schema';

export const SOURCES = Source.array().parse([
  { id: 'rc_manual', title: 'RCMS Bihar: User Manual (new ration card)', url: 'https://rconline.bihar.gov.in/Content/UserManual.pdf', kind: 'official', checked: '2026-11-28' },
  { id: 'rc_split_manual', title: 'RCMS Bihar: Split User Manual (login via Meri Pehchaan)', url: 'https://rconline.bihar.gov.in/Content/SplitUserManual.pdf', kind: 'official', checked: '2026-11-28' },
  { id: 'india_services', title: 'services.india.gov.in: Apply for Jan Vitran / ration card, Bihar', url: 'https://services.india.gov.in/service/detail/apply-for-jan-vitran-ann-online-ration-card-bihar', kind: 'official', checked: '2026-11-28' },
  { id: 'nfsa_features', title: 'NFSA: Salient features of the Act', url: 'https://nfsa.gov.in/portal/Salient_Features_NFSA_AA', kind: 'official', checked: '2026-11-28' },
  { id: 'nfsa_act', title: 'NFSA portal: National Food Security Act page', url: 'https://nfsa.gov.in/portal/nfsa-act', kind: 'official', checked: '2026-11-28' },
  { id: 'nfsa_bihar', title: 'NFSA: Bihar state page (helpline, card counts)', url: 'https://www.nfsa.gov.in/State/BR', kind: 'official', checked: '2026-11-28' },
  { id: 'news_cm_30days', title: 'News report: Bihar CM announcement on ration cards (12 Nov 2026)', url: 'https://www.newkerala.com/news/a/bihar-deliver-pds-rations-doorsteps-people-above-75-893.htm', kind: 'news', checked: '2026-11-28' },
  { id: 'wiki_districts', title: 'Wikipedia: List of districts of Bihar (official site unreachable during check)', url: 'https://en.wikipedia.org/wiki/List_of_districts_of_Bihar', kind: 'secondary', checked: '2026-11-28' },
  { id: 'pmuy_about', title: 'Pradhan Mantri Ujjwala Yojana: About and eligibility', url: 'https://pmuy.gov.in/about.html', kind: 'official', checked: '2026-12-12' },
  { id: 'fcp_bihar', title: 'Bihar Food & Consumer Protection Department', url: 'https://state.bihar.gov.in/fcp', kind: 'official', checked: '2026-11-28' },
]);

export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);
