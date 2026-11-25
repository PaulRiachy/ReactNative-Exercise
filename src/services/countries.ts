import { REST_COUNTRIES_API_KEY } from '@env';

export type Country = {
  id: string;
  name: string;
  population: number;
  flagUrl?: string;
};

const endpoint = 'https://api.restcountries.com/countries/v5';
const pageSize = 6;

type ApiCountry = {
  codes?: { alpha_2?: string };
  names: { common: string };
  population: number;
  flag?: { url_png?: string };
};

type CountriesResponse = {
  data?: {
    objects: ApiCountry[];
    meta: { more: boolean };
  };
};

export async function fetchCountries(offset: number, signal: AbortSignal) {
  const apiKey = REST_COUNTRIES_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Set REST_COUNTRIES_API_KEY in .env and restart Metro.');
  }

  const parameters = new URLSearchParams({
    limit: String(pageSize),
    offset: String(offset),
    response_fields: 'names.common,codes.alpha_2,population,flag.url_png',
  });

  const response = await fetch(`${endpoint}?${parameters.toString()}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal,
  });
  if (response.status === 401) {
    throw new Error('Check REST_COUNTRIES_API_KEY in .env and restart Metro.');
  }
  if (!response.ok) {
    throw new Error(`Couldn’t load countries (HTTP ${response.status}).`);
  }

  const { data }: CountriesResponse = await response.json();
  if (!Array.isArray(data?.objects) || typeof data.meta?.more !== 'boolean') {
    throw new Error('The countries service returned an invalid response.');
  }

  const countries: Country[] = data.objects.map(
    ({ codes, names, population, flag }) => ({
      id: codes?.alpha_2 || names.common,
      name: names.common,
      population,
      flagUrl: flag?.url_png || undefined,
    }),
  );

  return {
    countries,
    nextOffset: data.meta.more ? offset + pageSize : null,
  };
}

export const formatPopulation = new Intl.NumberFormat('en-US').format;
