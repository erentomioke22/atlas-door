import * as migration_20261212_140609 from './20261212_140609';
import * as migration_20261214_100757_add_invoice_number_counters from './20261214_100757_add_invoice_number_counters';
import * as migration_20261214_101646_add_invoice_number_counters from './20261214_101646_add_invoice_number_counters';

export const migrations = [
  {
    up: migration_20261212_140609.up,
    down: migration_20261212_140609.down,
    name: '20261212_140609',
  },
  {
    up: migration_20261214_100757_add_invoice_number_counters.up,
    down: migration_20261214_100757_add_invoice_number_counters.down,
    name: '20261214_100757_add_invoice_number_counters',
  },
  {
    up: migration_20261214_101646_add_invoice_number_counters.up,
    down: migration_20261214_101646_add_invoice_number_counters.down,
    name: '20261214_101646_add_invoice_number_counters'
  },
];
