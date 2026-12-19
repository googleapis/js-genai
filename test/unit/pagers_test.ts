/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {PagedItem, PagedItemConfig, Pager} from '../../src/pagers.js';
import {
  Document,
  File,
  ListDocumentsParameters,
  ListDocumentsResponse,
  ListFilesParameters,
  ListFilesResponse,
} from '../../src/types.js';

class FakeFiles {
  private responseIndex = 0;
  constructor(private readonly responses: ListFilesResponse[]) {}

  list = async (params: ListFilesParameters = {}): Promise<Pager<File>> => {
    return new Pager<File>(
      PagedItem.PAGED_ITEM_FILES,
      (x: ListFilesParameters) => this.listInternal(x),
      await this.listInternal(params),
      params,
    );
  };

  private async listInternal(
    _params: ListFilesParameters,
  ): Promise<ListFilesResponse> {
    return Promise.resolve(this.responses[this.responseIndex++]);
  }
}

function buildListFilesResponse(
  pageIndex: string,
  numOfFiles: number,
  nextPageToken?: string,
): ListFilesResponse {
  const files = [];
  for (let i = 1; i <= numOfFiles; i++) {
    files.push({name: `files/${pageIndex}/${i}`} as File);
  }
  return {nextPageToken, files} as ListFilesResponse;
}

describe('Iterate items', () => {
  const testCases = [
    {
      name: 'empty response',
      params: {},
      responses: [new ListFilesResponse()],
      expectedFiles: [],
      expectedPages: 1,
    },
    {
      name: 'page size smaller than total files size',
      params: {config: {pageSize: 2}},
      responses: [
        buildListFilesResponse('page1', 2, 'token1'),
        buildListFilesResponse('page2', 1),
      ],
      expectedFiles: ['files/page1/1', 'files/page1/2', 'files/page2/1'],
      expectedPages: 2,
    },
    {
      name: 'page size greater than total files size',
      params: {config: {pageSize: 5}},
      responses: [buildListFilesResponse('page1', 2)],
      expectedFiles: ['files/page1/1', 'files/page1/2'],
      expectedPages: 1,
    },
    {
      name: 'page size equals to total files size',
      params: {config: {pageSize: 2}},
      responses: [buildListFilesResponse('page1', 2)],
      expectedFiles: ['files/page1/1', 'files/page1/2'],
      expectedPages: 1,
    },
    {
      name: 'middle empty page with nextPageToken',
      params: {},
      responses: [
        buildListFilesResponse('page1', 1, 'token1'),
        buildListFilesResponse('page2', 0, 'token2'),
        buildListFilesResponse('page3', 1),
      ],
      expectedFiles: ['files/page1/1', 'files/page3/1'],
      expectedPages: 3,
    },
    {
      name: 'leading consecutive empty pages with nextPageToken',
      params: {},
      responses: [
        buildListFilesResponse('page1', 0, 'token1'),
        buildListFilesResponse('page2', 0, 'token2'),
        buildListFilesResponse('page3', 1),
      ],
      expectedFiles: ['files/page3/1'],
      expectedPages: 3,
    },
    {
      name: 'trailing empty page after nextPageToken',
      params: {},
      responses: [
        buildListFilesResponse('page1', 1, 'token1'),
        buildListFilesResponse('page2', 0),
      ],
      expectedFiles: ['files/page1/1'],
      expectedPages: 2,
    },
    {
      name: 'all empty pages with nextPageToken',
      params: {},
      responses: [
        buildListFilesResponse('page1', 0, 'token1'),
        buildListFilesResponse('page2', 0),
      ],
      expectedFiles: [],
      expectedPages: 2,
    },
    {
      name: 'empty page with empty string nextPageToken stops cleanly',
      params: {},
      responses: [buildListFilesResponse('page1', 0, '')],
      expectedFiles: [],
      expectedPages: 1,
    },
  ];

  testCases.forEach(async (testCase) => {
    it(testCase.name + ' with iterator', async () => {
      const files = new FakeFiles(testCase.responses);
      const pager = await files.list(testCase.params);

      const fileNames = [];
      for await (const file of pager) {
        fileNames.push(file.name);
      }

      expect(fileNames).toEqual(testCase.expectedFiles);
    });

    it(testCase.name + ' with pager', async () => {
      const files = new FakeFiles(testCase.responses);
      const pager = await files.list(testCase.params);

      const fileNames = [];
      let page = pager.page;
      for (const file of page) {
        fileNames.push(file.name);
      }
      let numOfPages = 1;
      while (pager.hasNextPage()) {
        page = await pager.nextPage();
        numOfPages++;
        for (const file of page) {
          fileNames.push(file.name);
        }
      }

      expect(fileNames).toEqual(testCase.expectedFiles);
      expect(numOfPages).toEqual(testCase.expectedPages);
    });
  });
});

describe('Pager properties', () => {
  it('init values', async () => {
    const firstPageResponse = buildListFilesResponse('page1', 2, 'token1');
    const secondPageResponse = buildListFilesResponse('page2', 2);
    const params = {config: {pageSize: 10}};
    const pager = new Pager<File>(
      PagedItem.PAGED_ITEM_FILES,
      (_unused: ListFilesParameters) => Promise.resolve(secondPageResponse),
      firstPageResponse,
      params,
    );

    expect(pager.page).toEqual(firstPageResponse['files'] as File[]);
    expect(pager.name).toEqual('files');
    expect(pager.pageSize).toEqual(10);
    expect(pager.params).toEqual({
      config: {pageSize: 10, pageToken: 'token1'},
    });
    expect(params).toEqual({config: {pageSize: 10}});
    expect(pager.pageLength).toEqual(2);
    expect(pager.getItem(0)).toEqual({name: 'files/page1/1'});
  });

  it('next page', async () => {
    const firstPageResponse = buildListFilesResponse('page1', 2, 'token1');
    const secondPageResponse = buildListFilesResponse('page2', 1);
    const params = {config: {pageSize: 10}};
    const pager = new Pager<File>(
      PagedItem.PAGED_ITEM_FILES,
      (_unused: ListFilesParameters) => Promise.resolve(secondPageResponse),
      firstPageResponse,
      params,
    );
    await pager.nextPage();

    expect(pager.page).toEqual(secondPageResponse['files'] as File[]);
    expect(pager.name).toEqual('files');
    expect(pager.pageSize).toEqual(10);
    expect(pager.params).toEqual({
      config: {pageSize: 10, pageToken: undefined},
    });
    expect(params).toEqual({config: {pageSize: 10}});
    expect(pager.pageLength).toEqual(1);
    expect(pager.getItem(0)).toEqual({name: 'files/page2/1'});
  });

  it('paginates when params has parent without config', async () => {
    const responses: ListDocumentsResponse[] = [
      {
        documents: [{name: 'd1'}, {name: 'd2'}] as Document[],
        nextPageToken: 'p1',
      },
      {
        documents: [{name: 'd3'}] as Document[],
        nextPageToken: 'p2',
      },
      {
        documents: [{name: 'd4'}] as Document[],
      },
    ];
    const requestedTokens: Array<string | undefined> = [];
    const listInternal = async (
      reqParams: ListDocumentsParameters,
    ): Promise<ListDocumentsResponse> => {
      requestedTokens.push(reqParams.config?.pageToken);
      const token = reqParams.config?.pageToken;
      const idx = token ? Number(token.slice(1)) : 0;
      return responses[idx];
    };

    const callerParams: ListDocumentsParameters = {
      parent: 'fileSearchStores/s',
    };
    const pager = new Pager<Document>(
      PagedItem.PAGED_ITEM_DOCUMENTS,
      (x: PagedItemConfig) =>
        listInternal({parent: callerParams.parent, config: x.config}),
      await listInternal(callerParams),
      callerParams,
    );

    expect(pager.hasNextPage()).toBeTrue();
    expect(callerParams).toEqual({parent: 'fileSearchStores/s'});
    expect('config' in callerParams).toBeFalse();

    const names: Array<string | undefined> = [];
    for await (const doc of pager) {
      names.push(doc.name);
    }

    expect(names).toEqual(['d1', 'd2', 'd3', 'd4']);
    expect(requestedTokens).toEqual([undefined, 'p1', 'p2']);
  });

  it('paginates when params has parent and explicit config undefined', async () => {
    const responses: ListDocumentsResponse[] = [
      {
        documents: [{name: 'd1'}] as Document[],
        nextPageToken: 'p1',
      },
      {
        documents: [{name: 'd2'}] as Document[],
      },
    ];
    const listInternal = async (
      reqParams: ListDocumentsParameters,
    ): Promise<ListDocumentsResponse> => {
      const idx = reqParams.config?.pageToken ? 1 : 0;
      return responses[idx];
    };

    const callerParams: ListDocumentsParameters = {
      parent: 'fileSearchStores/s',
      config: undefined,
    };
    const pager = new Pager<Document>(
      PagedItem.PAGED_ITEM_DOCUMENTS,
      (x: PagedItemConfig) =>
        listInternal({parent: callerParams.parent, config: x.config}),
      await listInternal(callerParams),
      callerParams,
    );

    const names: Array<string | undefined> = [];
    for await (const doc of pager) {
      names.push(doc.name);
    }

    expect(names).toEqual(['d1', 'd2']);
    expect(callerParams.config).toBeUndefined();
  });

  it('does not mutate caller config object across reused list calls', async () => {
    const responses: ListFilesResponse[] = [
      buildListFilesResponse('page1', 1, 'p1'),
      buildListFilesResponse('page2', 1),
    ];
    const listInternal = async (
      reqParams: ListFilesParameters,
    ): Promise<ListFilesResponse> => {
      const idx = reqParams.config?.pageToken === 'p1' ? 1 : 0;
      return responses[idx];
    };

    const sharedConfig = Object.freeze({pageSize: 1});
    const pager1 = new Pager<File>(
      PagedItem.PAGED_ITEM_FILES,
      (x: ListFilesParameters) => listInternal(x),
      await listInternal({config: sharedConfig}),
      {config: sharedConfig},
    );

    expect('pageToken' in sharedConfig).toBeFalse();
    expect(pager1.page.map((f) => f.name)).toEqual(['files/page1/1']);
    expect(pager1.params.config?.pageToken).toEqual('p1');

    const pager2 = new Pager<File>(
      PagedItem.PAGED_ITEM_FILES,
      (x: ListFilesParameters) => listInternal(x),
      await listInternal({config: sharedConfig}),
      {config: sharedConfig},
    );

    expect(pager2.page.map((f) => f.name)).toEqual(['files/page1/1']);

    const allFromPager1: Array<string | undefined> = [];
    for await (const f of pager1) {
      allFromPager1.push(f.name);
    }
    expect(allFromPager1).toEqual(['files/page1/1', 'files/page2/1']);
    expect(sharedConfig).toEqual({pageSize: 1});
  });
});
