// What a migration looks like. A real one is a .ts file in schematics/migrations.
const { chain } = require('@angular-devkit/schematics');
const {
  renameCssVariables,
  renameImports,
} = require('../../../../../dist/whiteink/ngxb/schematics/utility/rename');

module.exports.default = () =>
  chain([
    renameCssVariables({ '--ngxb-old': '--ngxb-new' }),
    renameImports([
      {
        from: '@whiteink/ngxb/old',
        name: 'BsOld',
        toModule: '@whiteink/ngxb/new',
        toName: 'BsNew',
      },
      { from: '@whiteink/ngxb/old', name: 'BsOldType', toName: 'BsNewType' },
      { from: '@whiteink/ngxb/moved', toModule: '@whiteink/ngxb/here' },
    ]),
  ]);
