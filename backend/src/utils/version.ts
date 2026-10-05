export function compareVersion(current: string, latest: string): number{
    const currentParts = current.split(".").map(Number);
    const latestParts = latest.split(".").map(Number);

    const length = Math.max(currentParts.length, latestParts.length);

    for(let i=0; i<length; i++){
        const currentPart = currentParts[i] ?? 0;
        const latestPart = latestParts[i] ?? 0;

        if(currentPart < latestPart ){
            return -1;
        }

        if(currentPart > latestPart) return 1;
    }

    return 0;
}