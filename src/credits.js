// Shown on the Credits tab of the home screen's Settings window (SettingsWindow.buildCredits). Edit freely: each
// section is a card in its `color` with its title on a pill; `people` rows show the name on the left and what they did
// on the right (a role can be a list of lines, one under the other), `lines` are plain rows. The cards sit two
// to a row, level with each other, and the text shrinks if they don't fit.
export const CREDITS_TEAM = [
  { name: 'Brady Messick', role: ['Creator: concept and design', 'Front-end and back-end design', 'Building and enemy ideas'] },
  { name: 'Robert', role: 'Gameplay ideas, playtesting and balancing' },
  { name: 'Cole Martin', role: 'Game art, sound effects, UI/UX' },
  { name: 'Nathan DiCarlo', role: 'Testing and business analysis (Jira)' }
];

export const CREDITS_NOTES = [
  'Font: Lilita One by Juan Montoreano (SIL Open Font License)',
  'Made with Phaser'
];

export const CREDITS_SECTIONS = [
  { title: 'Team', color: 0x4caf3a, people: CREDITS_TEAM },
  {
    title: 'Audio',
    color: 0x3d8bdc,
    people: [
      { name: 'Supercell', role: 'Sound effects' },
      { name: 'Pixabay', role: 'Sound effects (pixabay.com)' }
    ],
    lines: [
      "Menu Music: 'Bomboclat Wallahi' by TR3N TEN (Produced by Tren Tenovic).",
      "Da Baby Car voice line: from 'Suge' by DaBaby (2019).",
      "Hatsune Queen voice effects: Hatsune Miku (Crypton Future Media)."
    ]
  },
  {
    title: 'Assets',
    color: 0xd99a1e,
    people: [
      { name: 'Supercell', role: 'Inspiration' },
      { name: 'ChatGPT', role: 'AI-generated images' }
    ]
  },
  { title: 'Font & Engine', color: 0x8a5cc8, lines: CREDITS_NOTES }
];

// Supercell's Fan Content Policy asks for this notice; drawn small at the bottom of the tab.
export const CREDITS_DISCLAIMER = 'This content is unofficial and is not endorsed by Supercell. For more information see '
  + 'Supercell\'s Fan Content Policy: www.supercell.com/fan-content-policy.';
