import {defineField, defineType} from 'sanity'
import {UndoIcon} from '@sanity/icons'

// Created by the web form at /odstoupeni-od-smlouvy (§ 1830a OZ). The customer has already got an
// e-mail confirming receipt; Medifree refunds manually and marks the withdrawal as resolved.

export const WITHDRAWAL_STATUSES = [
  {title: 'Nové', value: 'new'},
  {title: 'Vyřízené', value: 'resolved'},
]

const statusTitle = (value?: string) =>
  WITHDRAWAL_STATUSES.find((s) => s.value === value)?.title ?? value ?? ''

export const withdrawal = defineType({
  name: 'withdrawal',
  title: 'Odstoupení od smlouvy',
  type: 'document',
  icon: UndoIcon,
  fields: [
    defineField({
      name: 'status',
      title: 'Stav',
      type: 'string',
      initialValue: 'new',
      options: {list: WITHDRAWAL_STATUSES, layout: 'radio', direction: 'horizontal'},
      description: 'Po vrácení peněz (a případně převzetí zboží) přepněte na Vyřízené.',
    }),
    defineField({
      name: 'receivedAt',
      title: 'Přijato',
      type: 'datetime',
      readOnly: true,
    }),
    defineField({
      name: 'customer',
      title: 'Zákazník',
      type: 'object',
      readOnly: true,
      fields: [
        defineField({name: 'name', title: 'Jméno', type: 'string'}),
        defineField({name: 'email', title: 'E-mail', type: 'string'}),
      ],
    }),
    defineField({
      name: 'orderNumber',
      title: 'Objednávka (jak ji zákazník uvedl)',
      type: 'string',
      readOnly: true,
      description: 'Číslo objednávky nebo datum nákupu.',
    }),
    defineField({
      name: 'order',
      title: 'Nalezená objednávka',
      type: 'reference',
      to: [{type: 'order'}],
      weak: true,
      description:
        'Doplní se samo, když číslo objednávky i e-mail sedí. Jinak ji najděte ručně a vyberte.',
    }),
    defineField({
      name: 'scope',
      title: 'Rozsah',
      type: 'string',
      readOnly: true,
      options: {
        list: [
          {title: 'Celá objednávka', value: 'whole'},
          {title: 'Jen některé položky', value: 'partial'},
        ],
      },
    }),
    defineField({
      name: 'items',
      title: 'Položky',
      type: 'text',
      rows: 3,
      readOnly: true,
      hidden: ({document}) => document?.scope !== 'partial',
    }),
    defineField({
      name: 'reason',
      title: 'Důvod',
      type: 'text',
      rows: 3,
      readOnly: true,
    }),
    defineField({
      name: 'note',
      title: 'Interní poznámka',
      type: 'text',
      rows: 3,
      description: 'Např. kdy a kolik se vrátilo. Zákazník ji nevidí.',
    }),
  ],
  orderings: [
    {title: 'Nejnovější', name: 'receivedAtDesc', by: [{field: 'receivedAt', direction: 'desc'}]},
  ],
  preview: {
    select: {
      name: 'customer.name',
      email: 'customer.email',
      orderNumber: 'orderNumber',
      status: 'status',
      receivedAt: 'receivedAt',
    },
    prepare({name, email, orderNumber, status, receivedAt}) {
      const date = receivedAt ? new Date(receivedAt).toLocaleDateString('cs-CZ') : ''
      return {
        title: `${name || email || 'bez jména'} – ${orderNumber ?? '?'}`,
        subtitle: [statusTitle(status), date].filter(Boolean).join(' · '),
      }
    },
  },
})
