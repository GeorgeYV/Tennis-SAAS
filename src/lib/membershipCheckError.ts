// Thrown by the page when a join may have worked but could not be confirmed.
// The form then offers a page reload instead of resending the code.
export class MembershipCheckError extends Error {
  constructor() {
    super('membership check failed')
  }
}
