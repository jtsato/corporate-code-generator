export interface JavaRelationshipHttpParentStepModel {
  readonly path: string;
  readonly bodyLiteral: string;
}

export interface JavaRelationshipHttpTestTemplateModel {
  readonly packageName: string;
  readonly imports: readonly string[];
  readonly className: string;
  readonly activeProfile: string;
  readonly entityType: string;
  readonly endpointPath: string;
  /** Child repository first, then its targets from the most dependent to the least. */
  readonly repositories: readonly { readonly type: string; readonly fieldName: string }[];
  /** Targets in creation order, each created through its own endpoint. */
  readonly parentSteps: readonly JavaRelationshipHttpParentStepModel[];
  readonly childBodyLiteral: string;
  readonly childId: string;
  /** JSON name of the child identifier in a response item. */
  readonly childIdentifierJsonName: string;
  readonly relationships: readonly { readonly jsonName: string; readonly parentId: string }[];
  readonly parentPath: string;
  readonly parentId: string;
  readonly missingParentId: string;
  readonly subResourcePath: string;
  readonly missingSubResourcePath: string;
  readonly hasChildMessageKey: string;
  /** PATCH body that changes one plain attribute and leaves every relationship absent. */
  readonly patchAttribute?: { readonly bodyLiteral: string; readonly jsonName: string; readonly expectedText: string };
  /** First relationship that is required, for the PATCH null scenario that must answer 400. */
  readonly requiredRelationship?: { readonly jsonName: string };
  /** First optional relationship, for the PATCH null scenario that removes the parent. */
  readonly optionalRelationship?: { readonly jsonName: string };
}
