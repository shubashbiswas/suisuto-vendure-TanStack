import { defineDashboardExtension } from '@vendure/dashboard';
import { MultisiteControlPage } from './multisite-control-page';

defineDashboardExtension({
    routes: [
        {
            path: '/multisite',
            navMenuItem: {
                sectionId: 'settings',
                id: 'multisite',
                title: 'Multisite',
                order: 160,
            },
            component: () => <MultisiteControlPage initialTab="markets" />,
        },
        {
            path: '/markets',
            component: () => <MultisiteControlPage initialTab="markets" />,
        },
        {
            path: '/geoip-status',
            component: () => <MultisiteControlPage initialTab="geoip" />,
        },
    ],
});
