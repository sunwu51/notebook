import { headers } from 'next/headers';
import PlaygroundSession from './PlaygroundSession';

export default function PortPlaygroundPage() {
  const fetchSite = headers().get('sec-fetch-site');
  return <PlaygroundSession sameSite={fetchSite === 'same-site' || fetchSite === 'same-origin'} />;
}
