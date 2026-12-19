import { Inject, Injectable, Optional } from '@nestjs/common';
import * as net from 'node:net';
import { DEFAULT_GEO_HEADER_KEYS, MULTI_MARKET_OPTIONS } from '../constants/market.constants';
import { GeoProvider, MultiMarketPluginOptions } from '../types/market.types';
import { GeoIpHybridService } from './geoip-hybrid.service';

export interface RequestLike {
    headers?: Record<string, string | string[] | undefined>;
    ip?: string;
    socket?: { remoteAddress?: string };
    connection?: { remoteAddress?: string };
}

function normalizeIpAddress(ip: string): string {
    const trimmed = (ip || '').trim();
    if (trimmed.startsWith('::ffff:')) {
        return trimmed.slice(7);
    }
    return trimmed;
}

function ipv4ToBigInt(ip: string): bigint | null {
    const parts = ip.split('.');
    if (parts.length !== 4) return null;
    let res = 0n;
    for (const part of parts) {
        if (!/^\d{1,3}$/.test(part)) return null;
        const num = Number(part);
        if (num < 0 || num > 255) return null;
        res = (res << 8n) + BigInt(num);
    }
    return res;
}

function ipv6ToBigInt(ip: string): bigint | null {
    if (!ip.includes(':')) return null;
    const zoneIdx = ip.indexOf('%');
    const clean = zoneIdx >= 0 ? ip.slice(0, zoneIdx) : ip;
    const halves = clean.split('::');
    if (halves.length > 2) return null;

    const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
    const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];

    // Handle IPv4-mapped suffix if present
    const parseSegmentList = (segs: string[]): number[] | null => {
        const out: number[] = [];
        for (let i = 0; i < segs.length; i++) {
            const seg = segs[i];
            if (seg.includes('.') && i === segs.length - 1) {
                const v4 = ipv4ToBigInt(seg);
                if (v4 === null) return null;
                out.push(Number((v4 >> 16n) & 0xffffn));
                out.push(Number(v4 & 0xffffn));
            } else {
                if (!/^[0-9a-fA-F]{1,4}$/.test(seg)) return null;
                out.push(parseInt(seg, 16));
            }
        }
        return out;
    };

    const leftNums = parseSegmentList(left);
    const rightNums = parseSegmentList(right);
    if (!leftNums || !rightNums) return null;

    let full: number[];
    if (halves.length === 2) {
        const missing = 8 - (leftNums.length + rightNums.length);
        if (missing < 0) return null;
        full = [...leftNums, ...Array(missing).fill(0), ...rightNums];
    } else {
        if (leftNums.length !== 8) return null;
        full = leftNums;
    }

    let res = 0n;
    for (const n of full) {
        res = (res << 16n) + BigInt(n);
    }
    return res;
}

/**
 * Checks whether an IPv4/IPv6 address belongs to any of the provided IP/CIDR entries.
 */
export function isIpInCidrs(rawIp: string | null | undefined, cidrs: string[]): boolean {
    if (!rawIp || !Array.isArray(cidrs) || cidrs.length === 0) return false;
    const ip = normalizeIpAddress(rawIp);
    const ipKind = net.isIP(ip);
    if (!ipKind) return false;

    for (const rawCidr of cidrs) {
        const trimmed = (rawCidr || '').trim();
        if (!trimmed) continue;

        const [rawRange, prefixStr] = trimmed.split('/');
        const rangeIp = normalizeIpAddress(rawRange);
        const rangeKind = net.isIP(rangeIp);
        if (!rangeKind || rangeKind !== ipKind) continue;

        const maxBits = ipKind === 4 ? 32 : 128;
        const prefix = prefixStr !== undefined ? Number(prefixStr) : maxBits;
        if (!Number.isInteger(prefix) || prefix < 0 || prefix > maxBits) continue;

        const ipVal = ipKind === 4 ? ipv4ToBigInt(ip) : ipv6ToBigInt(ip);
        const rangeVal = rangeKind === 4 ? ipv4ToBigInt(rangeIp) : ipv6ToBigInt(rangeIp);
        if (ipVal === null || rangeVal === null) continue;

        const shift = BigInt(maxBits - prefix);
        if ((ipVal >> shift) === (rangeVal >> shift)) {
            return true;
        }
    }

    return false;
}

export function extractPeerIp(request: unknown): string | null {
    if (!request || typeof request !== 'object') return null;
    const req = request as RequestLike;
    const raw =
        req.socket?.remoteAddress ||
        req.connection?.remoteAddress ||
        req.ip ||
        null;
    if (!raw || typeof raw !== 'string') return null;
    return normalizeIpAddress(raw);
}

export class HeaderGeoProvider implements GeoProvider {
    headerKeys: string[];
    readonly allowMockHeaders: boolean;

    constructor(
        headerKeys: string[] = DEFAULT_GEO_HEADER_KEYS,
        allowMockHeaders: boolean = true
    ) {
        this.allowMockHeaders = allowMockHeaders;
        this.headerKeys = allowMockHeaders
            ? headerKeys
            : headerKeys.filter(k => !k.toLowerCase().includes('mock'));
    }

    async getCountry(request: unknown): Promise<string | null> {
        if (!request || typeof request !== 'object') {
            return null;
        }

        const req = request as RequestLike;
        const headers = req.headers || {};
        const isWebHeaders = typeof (headers as any).get === 'function';

        for (const key of this.headerKeys) {
            let val: string | string[] | null | undefined;
            if (isWebHeaders) {
                val = (headers as any).get(key) || (headers as any).get(key.toLowerCase());
            } else {
                val = (headers as Record<string, any>)[key.toLowerCase()] ?? (headers as Record<string, any>)[key];
            }

            if (val) {
                const country = Array.isArray(val) ? val[0] : val;
                if (country && typeof country === 'string' && country.trim().length > 0) {
                    const cleaned = country.trim().toUpperCase();
                    // ISO 3166-1 alpha-2 check: strictly 2 uppercase letters, excluding private/bogus codes
                    if (/^[A-Z]{2}$/.test(cleaned) && cleaned !== 'XX' && cleaned !== 'T1') {
                        return cleaned;
                    }
                }
            }
        }

        return null;
    }
}

@Injectable()
export class GeoIpService {
    private provider: GeoProvider;
    private readonly allowMockHeaders: boolean;
    private readonly hasCustomProvider: boolean;

    constructor(
        @Optional()
        @Inject(MULTI_MARKET_OPTIONS)
        options?: MultiMarketPluginOptions,
        @Optional()
        private readonly hybridService?: GeoIpHybridService
    ) {
        this.allowMockHeaders = options?.allowMockHeaders ?? false;
        this.hasCustomProvider = Boolean(options?.geoProvider);

        this.provider =
            options?.geoProvider ||
            new HeaderGeoProvider(
                options?.geoHeaderKeys || DEFAULT_GEO_HEADER_KEYS,
                this.allowMockHeaders
            );
    }

    async getCountry(request: unknown, trustedProxyCidrs: string[] = []): Promise<string | null> {
        try {
            if (trustedProxyCidrs.length > 0 && request && typeof request === 'object') {
                // Allow mock headers in dev/test when explicitly enabled; otherwise verify peer IP against trustedProxyCidrs
                const headers = (request as RequestLike).headers || {};
                const getHeader = (name: string) =>
                    typeof (headers as any).get === 'function'
                        ? (headers as any).get(name)
                        : (headers as Record<string, any>)[name] ?? (headers as Record<string, any>)[name.toLowerCase()];

                const hasMockHeader =
                    this.allowMockHeaders &&
                    Boolean(getHeader('x-mock-country') || getHeader('x-suisuto-mock-country'));

                if (!hasMockHeader) {
                    const peerIp = extractPeerIp(request);
                    if (!isIpInCidrs(peerIp, trustedProxyCidrs)) {
                        return null;
                    }
                }
            }

            if (!this.hasCustomProvider && this.hybridService) {
                return await this.hybridService.resolveCountry(request);
            }

            return await this.provider.getCountry(request);
        } catch (err) {
            return null;
        }
    }
}
