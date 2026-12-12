import * as migration_20261212_140609 from './20261212_140609';

export const migrations = [
  {
    up: migration_20261212_140609.up,
    down: migration_20261212_140609.down,
    name: '20261212_140609'
  },
];
