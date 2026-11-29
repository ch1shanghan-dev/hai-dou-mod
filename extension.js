import { lib, game } from "../../noname.js";

export const type = "extension";

export default async function () {
    const { createPackage } = await import("./main/extension-package.js");
    return createPackage({ lib, game });
}
