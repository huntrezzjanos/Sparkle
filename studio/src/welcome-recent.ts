export interface RecentProject {
  id: string;
  name: string;
  opened: number;
  parentPath?: string;
}

// Keep the last-opened inputs in this browser profile. Loading the Welcome
// list only reads metadata, even when a project contains large companion files.
const databaseName = 'infilteriterator-recent-projects';
const maximumRows = 8;
const maximumBytes = 128 * 1024 * 1024;
let opening: Promise<IDBDatabase> | undefined;

interface RecentEntry extends RecentProject {
  size: number;
}

function database(): Promise<IDBDatabase> {
  if (!opening) {
    opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('projects', {keyPath: 'id'});
        request.result.createObjectStore('files');
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); opening = undefined; };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
    }).catch(error => { opening = undefined; throw error; });
  }
  return opening;
}

function read<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listRecentProjects(): Promise<RecentProject[]> {
  const db = await database();
  const rows: RecentEntry[] = await read(db.transaction('projects').objectStore('projects').getAll());
  return rows.sort((a, b) => b.opened - a.opened);
}

export async function readRecentProject(id: string): Promise<File | undefined> {
  const db = await database();
  return read(db.transaction('files').objectStore('files').get(id));
}

export async function rememberProject(id: string, name: string, file: File, parentPath?: string): Promise<void> {
  if (file.size > maximumBytes) return;
  const db = await database();
  return new Promise((resolve, reject) => {
    // A single transaction keeps the files, index and eviction order in sync,
    // including when two Studio tabs open projects at the same time.
    const tx = db.transaction(['projects', 'files'], 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || Error('Recent project could not be stored.'));
    const entries = tx.objectStore('projects');
    const files = tx.objectStore('files');
    const entry: RecentEntry = {id, name, opened: Date.now(), size: file.size, parentPath};
    entries.put(entry);
    files.put(file, id);
    const all = entries.getAll();
    all.onsuccess = () => {
      const others: RecentEntry[] = all.result.filter(row => row.id !== id);
      others.sort((a, b) => b.opened - a.opened);
      let count = 1, bytes = file.size;
      for (const row of others) {
        if (count < maximumRows && bytes + row.size <= maximumBytes) {
          count += 1;
          bytes += row.size;
        } else {
          entries.delete(row.id);
          files.delete(row.id);
        }
      }
    };
  });
}
