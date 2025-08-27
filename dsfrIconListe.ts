export type dsfrIconsListType = {
    all: string[];
    [key: string]: string[];
};

const nativeDsfrIcons: string[] = Object.keys(
    import.meta.glob('/node_modules/@gouvfr/dsfr/dist/icons/**/*.svg', { eager: true }),
);
const clirIcons: string[] = Object.keys(
    import.meta.glob('/src/assets/icons/**/*.svg', { eager: true }),
);

const dsfrIcons: string[] = [...nativeDsfrIcons, ...clirIcons];

const dsfrIconsList: dsfrIconsListType = dsfrIcons
    .map((str) => {
        const arr = str.split('/');
        return arr[arr.length - 2];
    })
    .reduce((a, v) => ({ ...a, [v]: [] }), { all: [] });

dsfrIcons.forEach((str) => {
    const arr = str.split('/');
    const family = arr[arr.length - 2];
    const icon = arr[arr.length - 1].split('.svg')[0].replace(/fr--/, '');
    dsfrIconsList[family].push(icon);
    dsfrIconsList.all.push(icon);
});

export default dsfrIconsList;

