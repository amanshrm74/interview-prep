// SRP: split a class by who asks for changes (actors), drawn as class cards.
const GOD = { id: 'g', name: 'OrderService', props: ['placeOrder()', 'calculateTax()   ← finance', 'renderEmail()    ← marketing', 'saveToDb()       ← ops', 'exportCsv()      ← compliance'], tone: 'red' };
export default {
  engine: 'types',
  card: {
    emoji: '🔪',
    hook: 'A Swiss-army knife goes back for repair when one blade breaks. One module, one reason to change.',
    facts: [
      '"Reason to change" = an <b>actor</b> (finance, marketing, ops), not "does one thing".',
      'Symptoms: merge conflicts between teams in one file, unrelated tests breaking, huge constructors.',
      'Fix: split by actor, then <b>compose</b> the parts in a use case.',
    ],
    trap: 'Over-splitting into one-function classes. SRP is about change, not size.',
  },
  scenarios: [
    {
      name: 'God class pain',
      code: `class OrderService {
  placeOrder(cart) { /* … */ }
  calculateTax(order) { /* GST rules: finance */ }
  renderEmail(order) { /* template: marketing */ }
  saveToDb(order) { /* SQL: ops */ }
}`,
      outLabel: 'impact',
      steps: [
        { text: 'One class serves <b>four different teams</b>. Each method changes for a different reason.', line: '1-5', cards: [GOD], on: ['g'] },
        { text: 'Finance changes a tax rule <i>and</i> marketing edits the email template in the same week, in the same file: merge conflicts.', line: '3-4', hl: { g: ['calculateTax()', 'renderEmail()'] }, tsc: ['~merge conflict in OrderService.ts'] },
        { text: 'A typo in the email template breaks <b>order creation</b>, because everything ships and fails together.', bad: { g: ['renderEmail()'] }, tsc: ['~merge conflict', '!placeOrder tests fail'] },
      ],
    },
    {
      name: 'Split by reason to change',
      code: `class TaxCalculator   { calculate(order) {} }     // finance
class OrderEmailer    { send(order) {} }          // marketing
class OrderRepository { save(order) {} }          // ops

class PlaceOrder {                                 // the use case composes them
  constructor(private tax: TaxCalculator, private email: OrderEmailer, private repo: OrderRepository) {}
  async run(cart) { const o = this.tax.apply(cart); await this.repo.save(o); await this.email.send(o); }
}`,
      outLabel: 'impact',
      steps: [
        { text: 'Split the class <b>by actor</b>: each new class answers to one team.', line: '1-3', cards: [{ id: 't', name: 'TaxCalculator', props: ['calculate()'], tone: 'green', tag: 'finance' }, { id: 'e', name: 'OrderEmailer', props: ['send()'], tone: 'pink', tag: 'marketing' }, { id: 'r', name: 'OrderRepository', props: ['save()'], tone: 'blue', tag: 'ops' }] },
        { text: 'A <code>PlaceOrder</code> use case <b>composes</b> them. It holds the workflow, not the details.', line: '5-8', '+cards': [{ id: 'p', name: 'PlaceOrder', props: ['run(cart)'], tone: 'purple', via: 'composes' }], on: ['p'] },
        { text: 'Now a tax change touches one small file with focused tests, and an email typo can\'t break checkout.', on: ['t'], hl: { t: ['calculate()'] }, tsc: ['+1 file changed', '+only tax tests run'], note: '+Split by who changes it, not by how many lines it has.' },
      ],
    },
  ],
};
