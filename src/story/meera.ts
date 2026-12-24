import type { Journey } from './Journey.ts'
import { meera } from '../life/residents.ts'

// Optional conversations refer only to events already recorded in the journal.
export function meeraConversation(q: Journey, met: boolean) {
  const greeting = !met
    ? q.line([
        'Meera · Hi, Arjun! It’s Meera.\nArjun · Have we met?\nMeera · We grew up together. Take your time.',
        'മീര · അർജുൻ! ഇത് ഞാനാണ്, മീര.\nഅർജുൻ · ക്ഷമിക്കണം, നമ്മൾ മുമ്പ് കണ്ടിട്ടുണ്ടോ?\nമീര · നമ്മൾ ഒരുമിച്ചാണ് വളർന്നത്. ഓർമ വന്നില്ലെങ്കിലും സാരമില്ല.',
      ])
    : q.complete
      ? q.line([
          'You’re back! Let’s sit by the river. We can talk when you’re ready.',
          'നീ തിരിച്ചു വന്നല്ലോ! കുറച്ചു നേരം പുഴക്കരയിൽ ഇരിക്കാം. ഇന്ന് എല്ലാം പറയണമെന്നില്ല.',
        ])
      : q.line([meera.again, 'നിനക്കായി ഒരു കടലാസ് മാറ്റിവെച്ചിട്ടുണ്ട്. ആദ്യം പാലത്തിലെത്തുന്ന വള്ളം ജയിക്കും.'])
  const remembers = q.fragments >= 2
  return {
    greeting,
    role: q.line([meera.role, 'കളിക്കൂട്ടുകാരി']),
    topics: [
      [
        q.line(['What were we like?', 'ചെറുപ്പത്തിൽ നമ്മൾ എങ്ങനെയായിരുന്നു?']),
        q.line([
          'We raced paper boats. You folded the tip twice. Let me show you.',
          'മഴയിൽ നമ്മൾ കടലാസുവള്ളം ഓടിച്ചിരുന്നു. നീ എപ്പോഴും മുൻവശം രണ്ടുതവണ മടക്കും. ഞാൻ കാണിച്ചുതരാം.',
        ]),
      ],
      remembers
        ? [
            q.line(['I remember the courtyard.', 'മുറ്റം എനിക്ക് ഓർമയുണ്ട്.']),
            q.line([
              'Your father waited there while we counted petals. You always started with the smallest one.',
              'നമ്മൾ ഇതളുകൾ എണ്ണുമ്പോൾ നിന്റെ അച്ഛൻ അവിടെ കാത്തുനിൽക്കും. നീ ഏറ്റവും ചെറിയ ഇതളിൽ നിന്നാണ് തുടങ്ങാറ്.',
            ]),
          ]
        : [
            q.line([meera.topics[1][0], 'നമ്മൾ എവിടെയാണ് കളിച്ചിരുന്നത്?']),
            q.line([
              meera.topics[1][1],
              'കവലയ്ക്കടുത്തുള്ള വളവിൽ. ആരുടെ വള്ളമാണ് ആദ്യം എത്തുന്നതെന്ന് കാണാൻ നമ്മൾ പാലം വരെ ഓടും.',
            ]),
          ],
    ],
  }
}
