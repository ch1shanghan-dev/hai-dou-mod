import { lib, game, ui, get, ai, _status } from "../../noname.js";

export const type = "extension";

export default async function () {
	const { createPackage } = await import("./main/package.js");
	return createPackage({ lib, game, ui, get, ai, _status });
}
