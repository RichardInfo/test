import type { dsfrIconsListType } from '@clirUtils/dsfr/dsfrIconsList';

const getDsfrIcons = (): Record<string, any> => {
    const nativeDsfrIcons: string[] = Object.keys(
        import.meta.glob('/node_modules/@gouvfr/dsfr/dist/icons/**/*.svg', { eager: true }),
    );
    const clirIcons: string[] = Object.keys(
        import.meta.glob('/src/assets/icons/**/*.svg', { eager: true }),
    );
    const dsfrIcons: string[] = [...nativeDsfrIcons, ...clirIcons];
    const dsfrIconsList: dsfrIconsListType = dsfrIcons
        .map((dsfrIcon) => {
            const arr = dsfrIcon.split('/');
            // Respecte norme architecture icons : icons/**family**/icon.svg
            return arr[arr.length - 2];
        })
        .reduce((a, v) => ({ ...a, [v]: [] }), { all: [] });

    dsfrIcons.forEach((str) => {
        const arr: string[] = str.split('/');
        const family: string = arr[arr.length - 2];
        const icon: string = arr[arr.length - 1].split('.svg')[0].replace(/fr--/, '');
        dsfrIconsList[family].push(icon);
        dsfrIconsList.all.push(icon);
    });

    const $elts: { [key: string]: { [key: string]: string } } = {};
    for (const [family, elts] of Object.entries(dsfrIconsList)) {
        $elts[family] = {};
        elts.forEach((el) => ($elts[family][el.replace(/-/g, '_').toUpperCase()] = el));
    }
    return $elts;
};

export default getDsfrIcons;

