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
  readonly relationships: readonly { readonly jsonName: string; readonly parentId: string }[];
  readonly parentPath: string;
  readonly parentId: string;
  readonly missingParentId: string;
  readonly subResourcePath: string;
  readonly missingSubResourcePath: string;
  readonly hasChildMessageKey: string;
}
