# Third-party material

LaLista includes or relies on the third-party material listed here. Each item stays under its own license, and the KFA Source-Available License does not apply to it.

## Software

| Name | Used for | License |
| --- | --- | --- |
| [Astro](https://astro.build) | Static site framework and page transitions | MIT |
| [React](https://react.dev) and React DOM | Interactive trainer, exercises and progress screens | MIT |
| [@astrojs/react](https://docs.astro.build/en/guides/integrations-guide/react/) | Loads the React components in the pages | MIT |
| [Tailwind CSS](https://tailwindcss.com) | Styling (the generated stylesheet keeps its license banner) | MIT |

## Fonts

| Font | License | Source |
| --- | --- | --- |
| Figtree (variable, regular and italic) | SIL Open Font License 1.1 | Copyright 2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree). Self-hosted through [@fontsource-variable/figtree](https://fontsource.org/fonts/figtree) |
| Fraunces (variable, regular and italic) | SIL Open Font License 1.1 | Copyright 2020 The Fraunces Project Authors (github.com/undercasetype/Fraunces). Self-hosted through [@fontsource-variable/fraunces](https://fontsource.org/fonts/fraunces) |

Copies of Fraunces and Inter (Copyright 2016 The Inter Project Authors, https://github.com/rsms/inter) are kept in `scripts/brand/fonts/`, with their license text in `FONT-LICENSES.txt`. They are used only to draw the social preview image and are not served by the site.

## Data and services

| Name | Used for | Terms |
| --- | --- | --- |
| [ipa-dict](https://github.com/open-dict-data/ipa-dict) (`es_ES`) | IPA pronunciation transcriptions in the vocabulary data | MIT |
| [Lingua Libre](https://lingualibre.org/) and [Wikimedia Commons](https://commons.wikimedia.org/) | Source of the volunteer pronunciation recordings (see Media) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Piper TTS](https://github.com/rhasspy/piper) | Generated the text-to-speech recordings (see Media) | MIT |
| [WordReference](https://www.wordreference.com/) | Source of the default pronunciation recordings (see Media) and one of the references consulted for definitions | Site terms of WordReference |
| Diccionario de la lengua española (RAE) | Consulted for definitions | Site terms of the Real Academia Española |
| [Google Analytics](https://www.googletagmanager.com/) (gtag.js) | Visit statistics, loaded on every page | [Google Terms of Service](https://policies.google.com/terms) |
| Google Drive API and Google Identity Services | Optional sign-in and sync of the learner's progress file to the learner's own Google Drive | [Google Terms of Service](https://policies.google.com/terms) |
| [Dropbox API](https://www.dropbox.com/) | Optional sync of the learner's progress file to the learner's own Dropbox | Dropbox terms |

Definitions were informed by individual lookups on WordReference and the Real Academia Española's Diccionario de la lengua española (DLE), as the site's Credits page says.

## Media

**Pronunciation audio.** 5,337 MP3 files in `public/audio/`, named `<id>_1.mp3`, `<id>_2.mp3` and `<id>_3.mp3` after the vocabulary entry. Speaker credits are generated into `src/content/vocabulary/audio-credits.md` (by `npm run data:credits`) and shown on the site's Credits page. The per-recording outcomes and speaker names are in `data/vocabulary/audio-manifest.csv`.

- **WordReference recordings (`_1`): 1,747 files.** Pronunciations from [WordReference.com](https://www.wordreference.com/), credited on the Credits page. These recordings belong to WordReference.com and are credited to it. They are used for original, non-commercial educational content and limited use, and no open license is offered for them.
- **Lingua Libre recordings (`_2`): 1,589 files, CC BY 4.0.** Recorded by 34 volunteer speakers, who are named with their recording counts on the Credits page as the license requires. The project is run by Wikimédia France and the files are hosted on Wikimedia Commons. The recordings are used unmodified apart from file renaming.
- **Text-to-speech recordings (`_3`): 2,001 files.** Synthesized with Piper TTS (MIT) using the `es_ES-davefx-medium` voice, which the Credits page describes as trained on a CC0 dataset.

## License texts

<details>
<summary>SIL Open Font License 1.1</summary>

```
Copyright 2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree)
Copyright 2020 The Fraunces Project Authors (github.com/undercasetype/Fraunces)
Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

</details>

<details>
<summary>MIT License</summary>

```
MIT License

Astro and @astrojs/react: Copyright (c) 2021 Fred K. Schott; parts Copyright (c) 2020 sveltejs/kit contributors; parts Copyright (c) 2019-present, Yuxi (Evan) You and Vite contributors
React and React DOM: Copyright (c) Meta Platforms, Inc. and affiliates
Tailwind CSS: Copyright (c) Tailwind Labs, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

</details>
