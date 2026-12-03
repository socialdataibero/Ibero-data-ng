import { useEffect, useState } from 'react';
import { organizationsService } from '../../core/services/organizations.service';
import { datasetsService } from '../../core/services/datasets.service';
import type { Dataset, Organization } from '../../core/models/dataset.model';
import { RECENT_ITEMS } from './home.constants';

export function useHome() {
  const [loading, setLoading] = useState(true);
  const [recentDatasets, setRecentDatasets] = useState<Dataset[]>([]);
  const [recentOrganizations, setRecentOrganizations] = useState<Organization[]>([]);
  const [totalDatasets, setTotalDatasets] = useState(0);
  const [totalOrganizations, setTotalOrganizations] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [allOrgs, datasets, orgs] = await Promise.all([
          organizationsService.list(),
          datasetsService.listAllPaged({ limit: RECENT_ITEMS, sort: 'recent' }),
          organizationsService.recent(),
        ]);
        if (!active) return;
        setTotalOrganizations(allOrgs.length);
        // Only what this account can open: the per-organization counts include private datasets.
        setTotalDatasets(datasets.total);
        setRecentDatasets(datasets.items);
        setRecentOrganizations(orgs.slice(0, RECENT_ITEMS));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return { loading, recentDatasets, recentOrganizations, totalDatasets, totalOrganizations };
}
