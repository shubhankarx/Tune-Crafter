export interface MusicEra {
  year: string;
  title: string;
  caption: string;
  alt: string;
  base: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  onAccent: string;
  dark?: boolean;
}

export const eras: MusicEra[] = [
  { year: '1940s', title: 'On the air', caption: 'The dial glows. Everyone moves a little closer to the radio.', alt: 'A wooden table radio with an illuminated dial beside a shellac record.', base: '#241b17', surface: '#342923', ink: '#fff2d9', muted: '#d8c5ac', accent: '#f4c477', onAccent: '#271b0a', dark: true },
  { year: '1950s', title: 'One more dime', caption: 'A diner booth, a jukebox, and one song left to choose.', alt: 'Chrome and illuminated colored glass on a diner jukebox.', base: '#dceee7', surface: '#fff9e9', ink: '#182f30', muted: '#425f5d', accent: '#a52d3f', onAccent: '#fff9f4' },
  { year: '1960s', title: 'Keep the tape rolling', caption: 'The reels turn. Someone behind the glass signals another take.', alt: 'Two silver reels on an analog tape machine in a recording studio.', base: '#eee1b6', surface: '#fff4d8', ink: '#32291e', muted: '#655544', accent: '#a53c20', onAccent: '#fff9e8' },
  { year: '1970s', title: 'Side A', caption: 'Pull a record from its sleeve. Lower the needle into the first groove.', alt: 'A vinyl record, tonearm and orange sleeves beside a walnut turntable.', base: '#e6d8bd', surface: '#faf3e3', ink: '#312a22', muted: '#66594a', accent: '#96411d', onAccent: '#fffaf2' },
  { year: '1980s', title: 'Pocket mixtape', caption: 'Foam headphones on. A handwritten mix for the walk home.', alt: 'A portable cassette player, a tape and orange foam headphones.', base: '#182441', surface: '#233453', ink: '#f9f4e6', muted: '#c8d3e7', accent: '#ffac53', onAccent: '#271908', dark: true },
  { year: '1990s', title: 'The borrowed CD', caption: 'A jewel case clicks shut. Tilt the disc and catch the rainbow.', alt: 'An open silver portable CD player with a reflective disc on denim.', base: '#dce2e9', surface: '#f5f6fb', ink: '#192942', muted: '#516279', accent: '#304e9e', onAccent: '#ffffff' },
  { year: '2000s', title: 'Shuffle the library', caption: 'White earbud leads, a thumb on the wheel, a library in your pocket.', alt: 'A white digital music player with a click wheel and wired earbuds.', base: '#e1eff4', surface: '#fcfefe', ink: '#182c38', muted: '#476373', accent: '#076386', onAccent: '#ffffff' },
  { year: '2010s', title: 'Made you a playlist', caption: 'One pair of earbuds. A playlist sent across the café table.', alt: 'A smartphone displaying album art beside wired earbuds on a café table.', base: '#f3e0dc', surface: '#fff6ee', ink: '#3e2731', muted: '#775660', accent: '#aa3650', onAccent: '#ffffff' },
  { year: '2020s', title: 'Bedroom sessions', caption: 'Headphones nearby. A loop takes shape on the pads before breakfast.', alt: 'A compact pad controller and keyboard on a sunlit bedroom producer’s desk.', base: '#162b25', surface: '#253c34', ink: '#f0f5e9', muted: '#c1d3c7', accent: '#e6ac83', onAccent: '#332013', dark: true },
  { year: '2030s', title: 'Sound in the round', caption: 'An imagined listening room where moving a chair changes the mix.', alt: 'An imagined array of sculptural speakers encircling a light-filled room.', base: '#e8e3ef', surface: '#fcf9ff', ink: '#332944', muted: '#665875', accent: '#66468e', onAccent: '#ffffff' },
  { year: '2099', title: 'An orbital lullaby', caption: 'An imagined instrument hums against the silence outside the glass.', alt: 'An imagined orbital instrument with suspended silver resonator rings beside a planetary horizon.', base: '#09151c', surface: '#172830', ink: '#e7f8fa', muted: '#b0c9ce', accent: '#8deaf1', onAccent: '#10282d', dark: true },
];

export function eraImage(era: MusicEra) {
  return import.meta.env.BASE_URL + 'assets/eras/' + era.year + '.webp';
}
