const transferKey = 'studio-effect';
const timeoutMs = 120_000;
const channelName = (id: string) => 'infilteriterator-effect-' + id;
const expired = 'The Studio transfer expired. Open the effect from Studio again or choose the .arexport file.';

/** The new tab opens during the click. The effect only crosses tabs on the same origin. */
export async function openCurrentEffect(makeFile: () => Promise<File>): Promise<void> {
  if (typeof BroadcastChannel === 'undefined') throw Error('Save the Spark file and open it in the Viewer on this browser.');
  const id = crypto.randomUUID();
  const channel = new BroadcastChannel(channelName(id));
  const url = new URL('/infilteriteration_viewer/', location.href);
  url.hash = new URLSearchParams({[transferKey]: id}).toString();
  let timer: number | undefined;
  try {
    const tab = window.open(url, '_blank');
    if (!tab) throw Error('Allow a new tab to open the Viewer.');
    tab.opener = null;
    await new Promise<void>((resolve, reject) => {
      timer = window.setTimeout(() => reject(Error(expired)), timeoutMs);
      let started = false;
      channel.onmessage = async ({data}) => {
        if (data === 'received') { resolve(); return; }
        if (data !== 'ready' || started) return;
        started = true;
        try {
          channel.postMessage({file: await makeFile()});
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          channel.postMessage({error: message});
          reject(Error(message));
        }
      };
    });
  } finally {
    clearTimeout(timer);
    channel.close();
  }
}

export function receiveCurrentEffect(): Promise<File> | undefined {
  const url = new URL(location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const id = fragment.get(transferKey);
  if (!id) return;
  fragment.delete(transferKey);
  url.hash = fragment.toString();
  history.replaceState(history.state, '', url);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ||
      typeof BroadcastChannel === 'undefined') return Promise.reject(Error(expired));
  return new Promise<File>((resolve, reject) => {
    const channel = new BroadcastChannel(channelName(id));
    const timer = window.setTimeout(() => { channel.close(); reject(Error(expired)); }, timeoutMs);
    channel.onmessage = ({data}) => {
      clearTimeout(timer);
      if (data?.file instanceof File && /\.(?:arexport|arprojpkg|arproj)$/i.test(data.file.name)) {
        channel.postMessage('received');
        resolve(data.file);
      } else {
        reject(Error(typeof data?.error === 'string' ? data.error : 'The Studio transfer did not contain a supported Spark file.'));
      }
      channel.close();
    };
    channel.postMessage('ready');
  });
}
