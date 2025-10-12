import { NextRequest } from 'next/server';
import { apiGateway } from '../../../../gateway';

export async function GET(request: NextRequest) {
  return apiGateway.handleRequest(request);
}
