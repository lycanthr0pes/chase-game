import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";

describe("application shell", () => {
  it("provides the empty root without implementing unregistered UI", () => {
    render(<Home />);

    expect(
      screen.getByRole("main", { name: "ゲーム初期化領域" }),
    ).toBeInTheDocument();
  });
});
