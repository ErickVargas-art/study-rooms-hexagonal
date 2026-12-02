/** Rules of the Hexagonal Architecture: the core knows nothing about the outside world. */
module.exports = {
  forbidden: [
    {
      name: 'core-is-isolated',
      comment:
        'The core (domain, ports, services) cannot import adapters, config, npm packages or Node.js modules.',
      severity: 'error',
      from: { path: '^src/core' },
      to: { pathNot: '^src/core' },
    },
    {
      name: 'adapters-do-not-know-config',
      comment: 'Adapters cannot import the composition root.',
      severity: 'error',
      from: { path: '^src/adapters' },
      to: { path: '^src/config' },
    },
    {
      name: 'adapters-do-not-import-each-other',
      comment: 'An adapter can only talk to another adapter through the core.',
      severity: 'error',
      from: { path: '^src/adapters/(in|out)/([^/]+)/' },
      to: { path: '^src/adapters/', pathNot: '^src/adapters/$1/$2/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.js'] },
  },
};
