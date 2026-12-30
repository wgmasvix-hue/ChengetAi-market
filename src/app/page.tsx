import Directory from '../components/directory';
import { loadBusinesses } from '../lib/directory';

export default async function Home() {
  return <Directory businesses={await loadBusinesses()}/>;
}
