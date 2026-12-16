// OCP: a growing switch vs a plug-in interface.
export default {
  engine: 'types',
  card: {
    emoji: '🔌',
    hook: 'A power strip: you plug in a new device, you don\'t rewire the strip.',
    facts: [
      'Open for <b>extension</b>, closed for <b>modification</b>: new behaviour = new code, not edits to working code.',
      'Tools: interface + implementations (strategy), a registry/map instead of a switch, plugins, events.',
      'Apply where variation actually happens (payment methods, channels, doc types). Don\'t pre-abstract everything.',
    ],
    trap: 'The same <code>switch (type)</code> copied in several files: every new type means hunting down every copy.',
  },
  scenarios: [
    {
      name: 'Growing switch',
      code: `class NotificationService {
  send(user, msg, channel) {
    switch (channel) {
      case 'email': /* SES */ break;
      case 'sms':   /* SNS */ break;
      case 'push':  /* FCM */ break;
      case 'whatsapp': /* ← edit the core class again */ break;
    }
  }
}`,
      outLabel: 'risk',
      steps: [
        { text: 'The service switches over channels. It works for three.', line: '3-6', cards: [{ id: 'n', name: 'NotificationService', props: ['send(user, msg, channel)', "case 'email'", "case 'sms'", "case 'push'"], tone: 'amber' }] },
        { text: 'Adding WhatsApp means <b>editing the core class</b> (and the same switch in the preferences and billing code).', line: 7, cards: [{ id: 'n', name: 'NotificationService', props: ['send(user, msg, channel)', "case 'email'", "case 'sms'", "case 'push'", "case 'whatsapp'"], tone: 'red', tag: '!edited' }, { id: 'p', name: 'PreferencesUI', props: ["switch (channel) …"], tone: 'red', tag: '!edited' }, { id: 'b', name: 'BillingReport', props: ["switch (channel) …"], tone: 'red', tag: '!edited' }], hl: { n: ["case 'whatsapp'"] }, tsc: ['!3 files edited', '!re-test email, SMS and push'] },
      ],
    },
    {
      name: 'Plug in',
      code: `interface Channel { id: string; send(user: User, msg: string): Promise<void> }

class EmailChannel implements Channel { … }
class SmsChannel   implements Channel { … }
class WhatsAppChannel implements Channel { … }   // ✅ new file, nothing else edited

class NotificationService {
  constructor(private channels: Map<string, Channel>) {}
  send(user, msg, id) { return this.channels.get(id)!.send(user, msg); }
}`,
      outLabel: 'impact',
      steps: [
        { text: 'Introduce a <code>Channel</code> interface. The service depends on it, not on concrete channels.', line: '1,7-9', cards: [{ id: 'i', name: 'interface Channel', props: ['id', 'send(user, msg)'], tone: 'purple' }, { id: 's', name: 'NotificationService', props: ['channels: Map<id, Channel>', 'send() → channels.get(id).send()'], tone: 'blue', via: 'depends on' }] },
        { text: 'Email and SMS implement it.', line: '3-4', '+cards': [{ id: 'e', name: 'EmailChannel', props: ['send()'], tone: 'green', via: 'implements' }, { id: 'm', name: 'SmsChannel', props: ['send()'], tone: 'green' }] },
        { text: 'WhatsApp is <b>plugged in</b> as a new class and registered. The service and existing channels are untouched.', line: 5, '+cards': [{ id: 'w', name: 'WhatsAppChannel', props: ['send()'], tone: 'green', tag: '+new' }], on: ['w'], tsc: ['+1 new file', '+0 edits to tested code'] },
      ],
    },
  ],
};
