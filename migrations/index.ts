import * as migration_20261104_100130 from './20261104_100130';
import * as migration_20261104_105518 from './20261104_105518';
import * as migration_20261117_104917 from './20261117_104917';
import * as migration_20261122_132536 from './20261122_132536';

export const migrations = [
  {
    up: migration_20261104_100130.up,
    down: migration_20261104_100130.down,
    name: '20261104_100130',
  },
  {
    up: migration_20261104_105518.up,
    down: migration_20261104_105518.down,
    name: '20261104_105518',
  },
  {
    up: migration_20261117_104917.up,
    down: migration_20261117_104917.down,
    name: '20261117_104917',
  },
  {
    up: migration_20261122_132536.up,
    down: migration_20261122_132536.down,
    name: '20261122_132536'
  },
];
