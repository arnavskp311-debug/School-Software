import { NextResponse } from 'next/server';
import os from 'os';

export async function GET() {
  try {
    const interfaces = os.networkInterfaces();
    const candidates: { name: string; address: string }[] = [];

    for (const [name, netList] of Object.entries(interfaces)) {
      if (!netList) continue;
      for (const net of netList) {
        // Skip over non-IPv4 and internal loopback addresses
        const isIpv4 = net.family === 'IPv4' || (net.family as unknown as number) === 4;
        if (isIpv4 && !net.internal) {
          candidates.push({ name, address: net.address });
        }
      }
    }

    // Prefer common private LAN subnets (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
    // while avoiding virtual adapters (WSL, Hyper-V, Docker)
    let selectedIp = 'localhost';
    if (candidates.length > 0) {
      const preferred =
        candidates.find(
          (c) =>
            (c.address.startsWith('192.168.') || c.address.startsWith('10.')) &&
            !c.name.toLowerCase().includes('vethernet') &&
            !c.name.toLowerCase().includes('hyper-v') &&
            !c.name.toLowerCase().includes('virtual') &&
            !c.name.toLowerCase().includes('docker')
        ) ||
        candidates.find((c) => !c.name.toLowerCase().includes('vethernet')) ||
        candidates[0];

      selectedIp = preferred.address;
    }

    const port = process.env.PORT || '3000';
    const baseUrl = `http://${selectedIp}:${port}`;

    return NextResponse.json({
      success: true,
      data: {
        ip: selectedIp,
        port: parseInt(port, 10),
        baseUrl,
        allInterfaces: candidates,
      },
    });
  } catch (err) {
    console.error('Error detecting network info:', err);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to detect network info',
        data: { ip: 'localhost', port: 3000, baseUrl: 'http://localhost:3000', allInterfaces: [] },
      },
      { status: 500 }
    );
  }
}
